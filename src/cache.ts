import { DB_NAME, DB_VERSION, STORE_ICONS, STORE_KV } from "./const";
import type { IconExt } from "./types";

export interface IconEntry {
  model: string;
  ext: IconExt;
  blob: Blob;
  size: number;
  source: string;
  ts: number;
  lastUsed: number;
}

export interface CacheCaps {
  maxItems: number;
  maxBytes: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ICONS)) {
          const store = db.createObjectStore(STORE_ICONS, { keyPath: "model" });
          store.createIndex("lastUsed", "lastUsed", { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | null
): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        try {
          const tx = db.transaction(storeName, mode);
          const store = tx.objectStore(storeName);
          let result: T | undefined;
          let hasResult = false;
          const req = fn(store);
          if (req) {
            req.onsuccess = () => {
              result = req.result;
              hasResult = true;
            };
            req.onerror = () => {
              /* resolved as null on transaction abort/error */
            };
          }
          tx.oncomplete = () => resolve(hasResult ? (result as T) : null);
          tx.onerror = () => resolve(null);
          tx.onabort = () => resolve(null);
        } catch {
          resolve(null);
        }
      })
  );
}

export async function idbGetIcon(model: string): Promise<IconEntry | null> {
  const res = await withStore<IconEntry | undefined>(STORE_ICONS, "readonly", (s) => s.get(model));
  return res && res.blob ? res : null;
}

/** Best-effort LRU touch (does not block callers). */
export async function idbTouchIcon(model: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_ICONS, "readwrite");
    const store = tx.objectStore(STORE_ICONS);
    const req = store.get(model);
    req.onsuccess = () => {
      const entry = req.result as IconEntry | undefined;
      if (entry) {
        entry.lastUsed = Date.now();
        store.put(entry);
      }
    };
  } catch {
    /* ignore */
  }
}

/**
 * Store an icon and prune the least-recently-used entries until the cache is
 * back under 80% of both caps. The entry just written is never evicted.
 */
export async function idbPutIcon(entry: IconEntry, caps: CacheCaps): Promise<void> {
  const db = await openDb();
  if (!db) return;
  const maxItems = Math.max(1, Math.floor(caps.maxItems));
  const maxBytes = Math.max(1, Math.floor(caps.maxBytes));
  const targetItems = Math.max(1, Math.floor(maxItems * 0.8));
  const targetBytes = Math.max(1, Math.floor(maxBytes * 0.8));
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_ICONS, "readwrite");
      const store = tx.objectStore(STORE_ICONS);
      store.put(entry);
      const allReq = store.getAll();
      allReq.onsuccess = () => {
        try {
          const all = (allReq.result as IconEntry[]).filter((e) => e && typeof e.size === "number");
          let count = all.length;
          let bytes = all.reduce((sum, e) => sum + e.size, 0);
          if (count <= maxItems && bytes <= maxBytes) return;
          const oldest = all
            .filter((e) => e.model !== entry.model)
            .sort((a, b) => (a.lastUsed || a.ts || 0) - (b.lastUsed || b.ts || 0));
          for (const victim of oldest) {
            if (count <= targetItems && bytes <= targetBytes) break;
            store.delete(victim.model);
            count--;
            bytes -= victim.size;
          }
        } catch {
          /* ignore pruning errors */
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {
    /* ignore */
  }
}

export async function kvGet<T>(key: string): Promise<T | null> {
  const res = await withStore<T | undefined>(STORE_KV, "readonly", (s) => s.get(key));
  return res === undefined ? null : (res as T);
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  await withStore(STORE_KV, "readwrite", (s) => s.put(value, key));
}

export async function kvDel(key: string): Promise<void> {
  await withStore(STORE_KV, "readwrite", (s) => s.delete(key));
}

/** Diagnostics used by tests and the clear-cache action. */
export async function idbIconStats(): Promise<{ count: number; bytes: number; models: string[] }> {
  const all = await withStore<IconEntry[]>(STORE_ICONS, "readonly", (s) => s.getAll());
  const list = all ?? [];
  return {
    count: list.length,
    bytes: list.reduce((sum, e) => sum + (e.size || 0), 0),
    models: list.map((e) => e.model),
  };
}

export async function idbClearAll(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_ICONS, STORE_KV], "readwrite");
      tx.objectStore(STORE_ICONS).clear();
      tx.objectStore(STORE_KV).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch {
    /* ignore */
  }
}
