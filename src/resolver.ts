import { DEFAULT_MIRRORS, ICON_DIR, LOCAL_ICON_DIR } from "./const";
import type { IconExt, SvgMode } from "./types";

/** Trim and validate a icon/model identifier (e.g. "xiaomi.airp.mp5b"). */
export function sanitizeModel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const m = raw.trim();
  if (!m || m.length > 128) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9._+-]*$/.test(m)) return null;
  if (m.includes("..")) return null;
  return m;
}

function normalizeBase(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  if (!/^(https?:\/\/|\/)/i.test(t)) return "";
  return t.endsWith("/") ? t : `${t}/`;
}

export interface MirrorOptions {
  mirrors?: string[];
  base_url?: string;
}

/** Ordered, de-duplicated list of base URLs (base_url first, then mirrors, then defaults). */
export function normalizeMirrors(opts: MirrorOptions): string[] {
  const list: string[] = [];
  if (opts.base_url) list.push(opts.base_url);
  if (opts.mirrors?.length) list.push(...opts.mirrors);
  if (!list.length) list.push(...DEFAULT_MIRRORS);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const base = normalizeBase(item);
    if (base && !seen.has(base)) {
      seen.add(base);
      out.push(base);
    }
  }
  return out.length ? out : [...DEFAULT_MIRRORS];
}

export const svgUrl = (base: string, model: string): string =>
  `${base}svg/${encodeURIComponent(model)}.svg`;

export const pngUrl = (base: string, model: string): string =>
  `${base}${encodeURIComponent(ICON_DIR)}/${encodeURIComponent(model)}.png`;

export const localSvgUrl = (model: string): string =>
  `${LOCAL_ICON_DIR}${encodeURIComponent(model)}.svg`;

export const localPngUrl = (model: string): string =>
  `${LOCAL_ICON_DIR}${encodeURIComponent(model)}.png`;

export interface CandidateUrl {
  url: string;
  /** Mirror base URL (or "local" for the /local override directory). */
  mirror: string;
}

export interface Candidate {
  variant: IconExt;
  urls: CandidateUrl[];
}

/**
 * "has"    svg-index says this model has an SVG
 * "lacks"  svg-index is present and has no SVG for this model, or no SVG exists in the repo
 * "unknown" svg-index could not be checked (network error) -> optimistic SVG attempt
 */
export type SvgIndexState = "has" | "lacks" | "unknown";

export interface CandidateOptions {
  model: string;
  mirrors: string[];
  svgMode: SvgMode;
  svgIndex: SvgIndexState;
  localFirst: boolean;
  isNeg: (variant: IconExt) => boolean;
}

/**
 * Candidate groups in attempt order. Within one group every URL is the same
 * variant (svg or png); the loader only marks a variant as missing after all
 * URLs in its group failed.
 */
export function buildCandidates(opts: CandidateOptions): Candidate[] {
  const { model, mirrors, svgMode, svgIndex, localFirst, isNeg } = opts;
  const wantSvg = svgMode === "prefer" ? true : svgMode === "off" ? false : svgIndex !== "lacks";

  const svgUrls: CandidateUrl[] = [];
  const pngUrls: CandidateUrl[] = [];
  if (localFirst) {
    svgUrls.push({ url: localSvgUrl(model), mirror: "local" });
    pngUrls.push({ url: localPngUrl(model), mirror: "local" });
  }
  for (const base of mirrors) svgUrls.push({ url: svgUrl(base, model), mirror: base });
  for (const base of mirrors) pngUrls.push({ url: pngUrl(base, model), mirror: base });

  const candidates: Candidate[] = [];
  if (wantSvg && !isNeg("svg")) candidates.push({ variant: "svg", urls: svgUrls });
  if (!isNeg("png")) candidates.push({ variant: "png", urls: pngUrls });
  return candidates;
}
