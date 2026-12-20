import { FETCH_TIMEOUT_MS, KV_MANIFEST, KV_SVG_INDEX, SVG_INDEX_TTL_MS } from "./const";
import { kvGet, kvSet } from "./cache";
import type { SvgIndexState } from "./resolver";
import type { Manifest, ManifestEntry } from "./types";

const listeners = new Set<() => void>();
let memoryManifest: Manifest | null = null;
let manifestInflight: Promise<Manifest | null> | null = null;
let revalidationStarted = false;

export function onManifestChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notify(): void {
  for (const cb of [...listeners]) {
    try {
      cb();
    } catch {
      /* listener errors must not break others */
    }
  }
}

interface CachedManifest {
  manifest: Manifest;
  fetchedAt: number;
}

/** Manifest candidates: icon-repo mirrors first, then the copy shipped next to the bundle. */
export function manifestUrls(mirrors: string[]): string[] {
  const urls = mirrors.map((m) => `${m}manifest.json`);
  try {
    urls.push(new URL("./manifest.json", import.meta.url).href);
  } catch {
    /* import.meta.url unavailable */
  }
  return [...new Set(urls)];
}

interface FetchResult {
  ok: boolean;
  status: number;
  data?: unknown;
  networkError?: boolean;
}

async function fetchJson(url: string): Promise<FetchResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "default" });
    if (!res.ok) return { ok: false, status: res.status };
    const data: unknown = await res.json();
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, networkError: true };
  } finally {
    clearTimeout(timer);
  }
}

function isValidManifest(data: unknown): data is Manifest {
  if (!data || typeof data !== "object") return false;
  const m = data as Partial<Manifest>;
  return (
    typeof m.version === "string" &&
    !!m.icons &&
    typeof m.icons === "object" &&
    Array.isArray(m.categories) &&
    Array.isArray(m.brands)
  );
}

async function fetchManifest(mirrors: string[]): Promise<Manifest | null> {
  for (const url of manifestUrls(mirrors)) {
    const res = await fetchJson(url);
    if (res.ok && isValidManifest(res.data)) return res.data;
  }
  return null;
}

export function getManifestSync(): Manifest | null {
  return memoryManifest;
}

export function getManifestEntry(model: string): ManifestEntry | undefined {
  const entry = memoryManifest?.icons?.[model];
  return Array.isArray(entry) ? entry : undefined;
}

export function lookupName(model: string): string | null {
  const entry = getManifestEntry(model);
  return entry && typeof entry[0] === "string" ? entry[0] : null;
}

/**
 * Return the full icon-name manifest, caching it in IndexedDB.
 * - cached copy is returned immediately (offline-friendly)
 * - a background revalidation runs at most once per page load; a newer
 *   `version` replaces the cache and notifies rendered cards
 * - with no cache it fetches once and persists the result
 */
export function ensureManifest(mirrors: string[]): Promise<Manifest | null> {
  if (memoryManifest) {
    void revalidateManifest(mirrors);
    return Promise.resolve(memoryManifest);
  }
  if (manifestInflight) return manifestInflight;
  const p = (async (): Promise<Manifest | null> => {
    const cached = await kvGet<CachedManifest>(KV_MANIFEST);
    if (cached?.manifest && isValidManifest(cached.manifest)) {
      memoryManifest = cached.manifest;
      notify();
      void revalidateManifest(mirrors);
      return memoryManifest;
    }
    const fresh = await fetchManifest(mirrors);
    if (fresh) {
      memoryManifest = fresh;
      revalidationStarted = true;
      await kvSet(KV_MANIFEST, { manifest: fresh, fetchedAt: Date.now() } satisfies CachedManifest);
      notify();
    }
    return memoryManifest;
  })().finally(() => {
    manifestInflight = null;
  });
  manifestInflight = p;
  return p;
}

async function revalidateManifest(mirrors: string[]): Promise<void> {
  if (revalidationStarted) return;
  revalidationStarted = true;
  try {
    const fresh = await fetchManifest(mirrors);
    if (!fresh) return;
    const changed = !memoryManifest || fresh.version !== memoryManifest.version;
    memoryManifest = fresh;
    await kvSet(KV_MANIFEST, { manifest: fresh, fetchedAt: Date.now() } satisfies CachedManifest);
    if (changed) notify();
  } catch {
    /* keep the cached manifest on any failure */
  }
}

type SvgIndexResolved =
  | { state: "ok"; models: Set<string> }
  | { state: "missing" }
  | { state: "error" };

interface CachedSvgIndex {
  state: "ok" | "missing";
  models?: string[];
  fetchedAt: number;
}

const svgIndexInflight = new Map<string, Promise<SvgIndexResolved>>();

function extractModels(data: unknown): string[] | null {
  if (Array.isArray(data)) {
    return data.every((x) => typeof x === "string") ? (data as string[]) : null;
  }
  if (data && typeof data === "object") {
    const models = (data as { models?: unknown }).models;
    if (Array.isArray(models) && models.every((x) => typeof x === "string")) return models as string[];
  }
  return null;
}

async function resolveSvgIndex(mirrors: string[]): Promise<SvgIndexResolved> {
  const cached = await kvGet<CachedSvgIndex>(KV_SVG_INDEX);
  const cachedResolved = (c: CachedSvgIndex): SvgIndexResolved =>
    c.state === "ok" && Array.isArray(c.models) ? { state: "ok", models: new Set(c.models) } : { state: "missing" };
  if (cached && Date.now() - cached.fetchedAt < SVG_INDEX_TTL_MS) return cachedResolved(cached);

  let sawAbsent = false;
  let sawNetworkError = false;
  for (const url of mirrors.map((m) => `${m}svg-index.json`)) {
    const res = await fetchJson(url);
    if (res.ok) {
      const models = extractModels(res.data);
      if (models) {
        await kvSet(KV_SVG_INDEX, { state: "ok", models, fetchedAt: Date.now() } satisfies CachedSvgIndex);
        return { state: "ok", models: new Set(models) };
      }
      sawAbsent = true;
      continue;
    }
    if (res.networkError) sawNetworkError = true;
    else sawAbsent = true;
  }
  if (sawNetworkError && !sawAbsent) {
    // Could not reach any mirror: reuse a stale cache if we have one, else be optimistic.
    return cached ? cachedResolved(cached) : { state: "error" };
  }
  await kvSet(KV_SVG_INDEX, { state: "missing", fetchedAt: Date.now() } satisfies CachedSvgIndex);
  return { state: "missing" };
}

/**
 * Whether the icon repo has an SVG for `model`, using svg-index.json cached in
 * IndexedDB for 12h. "unknown" means the index could not be checked (network
 * failure) and the loader should optimistically try the SVG first.
 */
export async function getSvgIndexState(model: string, mirrors: string[]): Promise<SvgIndexState> {
  const key = mirrors.join("|");
  let p = svgIndexInflight.get(key);
  if (!p) {
    p = resolveSvgIndex(mirrors).finally(() => {
      svgIndexInflight.delete(key);
    });
    svgIndexInflight.set(key, p);
  }
  const resolved = await p;
  if (resolved.state === "ok") return resolved.models.has(model) ? "has" : "lacks";
  if (resolved.state === "missing") return "lacks";
  return "unknown";
}
