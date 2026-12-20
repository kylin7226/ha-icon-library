import { DEFAULT_MAX_BYTES, DEFAULT_MAX_ITEMS, FETCH_TIMEOUT_MS, MEMORY_MAX, MISS_TTL_MS, negKey } from "./const";
import { idbGetIcon, idbPutIcon, idbTouchIcon, kvGet, kvSet } from "./cache";
import type { CacheCaps, IconEntry } from "./cache";
import { getManifestEntry, getSvgIndexState } from "./manifest";
import { buildCandidates, sanitizeModel } from "./resolver";
import type { IconExt, IconResult, SvgMode } from "./types";

interface MemEntry {
  url: string;
  ext: IconExt;
}

const memory = new Map<string, MemEntry>();
const inflight = new Map<string, Promise<IconResult>>();
const negMemory = new Map<string, number>();

/** Network concurrency limit so a grid of tiles does not burst every mirror at once. */
const MAX_CONCURRENT_FETCHES = 10;
let activeFetches = 0;
const fetchWaiters: Array<() => void> = [];

async function withFetchSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeFetches >= MAX_CONCURRENT_FETCHES) {
    await new Promise<void>((resolve) => fetchWaiters.push(resolve));
  }
  activeFetches++;
  try {
    return await fn();
  } finally {
    activeFetches--;
    const next = fetchWaiters.shift();
    if (next) next();
  }
}

/**
 * Per-mirror health: after a few consecutive failures a mirror is demoted for
 * a short cooldown, so remaining icons go straight to the next mirror instead
 * of each paying the failed attempt first (e.g. jsDelivr 403 bursts).
 */
interface MirrorHealth {
  failures: number;
  penalizedUntil: number;
}
const mirrorHealth = new Map<string, MirrorHealth>();
const MIRROR_FAILURE_THRESHOLD = 2;
const MIRROR_COOLDOWN_MS = 2 * 60 * 1000;

function isMirrorPenalized(mirror: string): boolean {
  if (mirror === "local") return false;
  const h = mirrorHealth.get(mirror);
  return !!h && h.penalizedUntil > Date.now();
}

function noteMirrorResult(mirror: string, ok: boolean): void {
  if (mirror === "local") return;
  if (ok) {
    mirrorHealth.delete(mirror);
    return;
  }
  const h = mirrorHealth.get(mirror) ?? { failures: 0, penalizedUntil: 0 };
  h.failures++;
  if (h.failures >= MIRROR_FAILURE_THRESHOLD) {
    h.penalizedUntil = Date.now() + MIRROR_COOLDOWN_MS;
    h.failures = 0;
  }
  mirrorHealth.set(mirror, h);
}

export interface LoadOptions {
  model: string;
  svgMode: SvgMode;
  mirrors: string[];
  localFirst: boolean;
  caps?: CacheCaps;
}

function memGet(model: string): MemEntry | undefined {
  const entry = memory.get(model);
  if (!entry) return undefined;
  // refresh LRU position
  memory.delete(model);
  memory.set(model, entry);
  return entry;
}

function memPut(model: string, url: string, ext: IconExt): void {
  const old = memory.get(model);
  if (old) {
    try {
      URL.revokeObjectURL(old.url);
    } catch {
      /* ignore */
    }
    memory.delete(model);
  }
  memory.set(model, { url, ext });
  while (memory.size > MEMORY_MAX) {
    const first = memory.keys().next().value as string | undefined;
    if (first === undefined) break;
    const victim = memory.get(first);
    if (victim) {
      try {
        URL.revokeObjectURL(victim.url);
      } catch {
        /* ignore */
      }
    }
    memory.delete(first);
  }
}

async function isNeg(model: string, variant: IconExt): Promise<boolean> {
  const key = negKey(model, variant);
  const now = Date.now();
  const memExp = negMemory.get(key);
  if (memExp && memExp > now) return true;
  if (memExp) negMemory.delete(key);
  const exp = await kvGet<number>(key);
  if (typeof exp === "number" && exp > now) {
    negMemory.set(key, exp);
    return true;
  }
  return false;
}

async function setNeg(model: string, variant: IconExt): Promise<void> {
  const exp = Date.now() + MISS_TTL_MS;
  negMemory.set(negKey(model, variant), exp);
  await kvSet(negKey(model, variant), exp);
}

async function fetchBlob(url: string): Promise<Blob | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "default" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob && blob.size > 0 ? blob : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Load an icon for `model` using: memory -> IndexedDB (LRU) -> network
 * (SVG first when the svg-index says so, PNG fallback, mirror fallback).
 * Only fetches when called; the card calls it once the element is visible.
 */
export function loadIcon(opts: LoadOptions): Promise<IconResult> {
  const model = sanitizeModel(opts.model);
  if (!model) return Promise.resolve({ ok: false, model: String(opts.model ?? ""), reason: "invalid" });

  const mem = memGet(model);
  if (mem) return Promise.resolve({ ok: true, model, ext: mem.ext, url: mem.url, source: "memory" });

  const entry = getManifestEntry(model);
  if (entry && entry[3] === 2) return Promise.resolve({ ok: false, model, reason: "no-image" });

  const existing = inflight.get(model);
  if (existing) return existing;
  const p = doLoad({ ...opts, model }).finally(() => {
    if (inflight.get(model) === p) inflight.delete(model);
  });
  inflight.set(model, p);
  return p;
}

async function doLoad(opts: LoadOptions & { model: string }): Promise<IconResult> {
  const { model, mirrors, svgMode, localFirst } = opts;
  const caps: CacheCaps = {
    maxItems: opts.caps?.maxItems && opts.caps.maxItems > 0 ? opts.caps.maxItems : DEFAULT_MAX_ITEMS,
    maxBytes: opts.caps?.maxBytes && opts.caps.maxBytes > 0 ? opts.caps.maxBytes : DEFAULT_MAX_BYTES,
  };

  // L2: IndexedDB
  const cached = await idbGetIcon(model);
  if (cached && cached.blob && cached.blob.size > 0) {
    void idbTouchIcon(model);
    const url = URL.createObjectURL(cached.blob);
    memPut(model, url, cached.ext);
    return { ok: true, model, ext: cached.ext, url, source: "idb" };
  }

  // Decide whether an SVG should be attempted first.
  let svgIndex: "has" | "lacks" | "unknown" = "unknown";
  if (svgMode === "auto") svgIndex = await getSvgIndexState(model, mirrors);

  const negSvg = await isNeg(model, "svg");
  const negPng = await isNeg(model, "png");
  const candidates = buildCandidates({
    model,
    mirrors,
    svgMode,
    svgIndex,
    localFirst,
    isNeg: (variant) => (variant === "svg" ? negSvg : negPng),
  });

  for (const candidate of candidates) {
    // Healthy mirrors first; penalized ones stay as a last resort.
    const urls = [...candidate.urls].sort(
      (a, b) => Number(isMirrorPenalized(a.mirror)) - Number(isMirrorPenalized(b.mirror))
    );
    for (const item of urls) {
      const blob = await withFetchSlot(() => fetchBlob(item.url));
      noteMirrorResult(item.mirror, !!blob);
      if (blob) {
        const entry: IconEntry = {
          model,
          ext: candidate.variant,
          blob,
          size: blob.size,
          source: item.url,
          ts: Date.now(),
          lastUsed: Date.now(),
        };
        await idbPutIcon(entry, caps);
        const objUrl = URL.createObjectURL(blob);
        memPut(model, objUrl, candidate.variant);
        return { ok: true, model, ext: candidate.variant, url: objUrl, source: "network" };
      }
    }
    // Every mirror failed for this variant: remember the miss for a while.
    await setNeg(model, candidate.variant);
  }

  return { ok: false, model, reason: "missing" };
}
