export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  themes?: Record<string, unknown>;
  language?: string;
  callService?: (...args: unknown[]) => Promise<unknown>;
  [key: string]: unknown;
}

export type SvgMode = "auto" | "prefer" | "off";

export interface CacheConfig {
  max_items?: number;
  max_bytes?: number;
}

export interface IconLibraryConfig {
  type: string;
  entity?: string;
  model?: string;
  model_attr?: string;
  size?: number;
  show_name?: boolean;
  svg_mode?: SvgMode;
  mirrors?: string[];
  base_url?: string;
  local_first?: boolean;
  cache?: CacheConfig;
}

/** [name, categoryIndex, brandIndex, flag?] — flag 1 = removed from catalog, 2 = no image */
export type ManifestEntry = [string, number, number, number?];

export interface Manifest {
  version: string;
  generated_at?: string;
  categories: string[];
  brands: string[];
  icons: Record<string, ManifestEntry>;
}

export interface SvgIndex {
  version?: string;
  generated_at?: string;
  models: string[];
}

export type IconExt = "svg" | "png";

export type IconResult =
  | {
      ok: true;
      model: string;
      ext: IconExt;
      url: string;
      source: "memory" | "idb" | "network";
    }
  | {
      ok: false;
      model: string;
      reason: "invalid" | "missing" | "no-image";
    };
