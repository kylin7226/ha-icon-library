import { DEFAULT_MIRRORS, ICON_CHUNK_COUNT, ICON_SET_PREFIX, ICON_SET_VIEWBOX } from "./const";
import { ensureManifest, onManifestChange } from "./manifest";
import { UNTRACED_MODELS } from "./icon-meta";
import { sanitizeModel } from "./resolver";

export interface IconLibraryIconDefinition {
  path: string;
  viewBox: string;
}

export interface IconLibraryIconListItem {
  name: string;
  keywords?: string[];
}

type IconChunk = Record<string, string>;

/** FNV-1a 32-bit hash — must match scripts/build-icons.mjs. */
export function iconChunkIndex(model: string, chunkCount: number): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < model.length; i++) {
    hash ^= model.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % chunkCount;
}

function chunkBaseUrl(): string {
  try {
    return new URL("./icons/", import.meta.url).href;
  } catch {
    return "/local/community/ha-icon-library/icons/";
  }
}

const chunkCache = new Map<number, Promise<IconChunk>>();

function loadChunk(index: number): Promise<IconChunk> {
  let pending = chunkCache.get(index);
  if (!pending) {
    const url = `${chunkBaseUrl()}icon-${index}.js`;
    pending = import(/* webpackIgnore: true */ /* @vite-ignore */ url)
      .then((mod: { default?: IconChunk }) => mod?.default ?? {})
      .catch((err: unknown) => {
        chunkCache.delete(index);
        // eslint-disable-next-line no-console
        console.warn(`icon library: failed to load icon chunk ${index}`, err);
        return {};
      });
    chunkCache.set(index, pending);
  }
  return pending;
}

/**
 * window.customIcons["pk"].getIcon(name) — returns { path, viewBox } for
 * <ha-icon icon="pk:<model>">. Icons are single-color silhouettes traced
 * from the product sample images and tinted with `currentColor` by HA.
 */
export async function getLibraryIcon(name: string): Promise<IconLibraryIconDefinition> {
  const model = sanitizeModel(name);
  if (!model) return { path: "", viewBox: ICON_SET_VIEWBOX };
  const chunk = await loadChunk(iconChunkIndex(model, ICON_CHUNK_COUNT));
  const path = chunk[model];
  return { path: typeof path === "string" ? path : "", viewBox: ICON_SET_VIEWBOX };
}

let iconListCache: Promise<IconLibraryIconListItem[]> | null = null;

onManifestChange(() => {
  iconListCache = null;
});

/**
 * window.customIcons["pk"].getIconList() — powers the native HA icon
 * picker (ha-icon-picker): names are model ids, keywords are the Chinese
 * product name, category and brand so users can search "空气净化器" etc.
 */
async function loadListManifest() {
  // Prefer the manifest.json shipped next to the bundle (instant, same origin);
  // fall back to the icon-repo mirrors when it is not installed.
  const local = await ensureManifest([]);
  if (local) return local;
  return ensureManifest(DEFAULT_MIRRORS);
}

export function getLibraryIconList(): Promise<IconLibraryIconListItem[]> {
  if (!iconListCache) {
    iconListCache = loadListManifest()
      .then((manifest) => {
        if (!manifest) {
          iconListCache = null;
          return [];
        }
        const list: IconLibraryIconListItem[] = [];
        for (const [model, entry] of Object.entries(manifest.icons)) {
          if (entry && entry[3] === 2) continue; // no sample image -> no traced icon
          if (UNTRACED_MODELS.has(model)) continue; // silhouette could not be traced
          const keywords = [entry?.[0] ?? "", manifest.categories[entry?.[1]] ?? "", manifest.brands[entry?.[2]] ?? ""]
            .map((k) => k.trim())
            .filter(Boolean);
          list.push({ name: model, keywords });
        }
        return list;
      })
      .catch(() => {
        iconListCache = null;
        return [];
      });
  }
  return iconListCache;
}

interface CustomIconsWindow {
  customIcons?: Record<string, { getIcon: (name: string) => Promise<IconLibraryIconDefinition>; getIconList?: () => Promise<IconLibraryIconListItem[]> }>;
  customIconsets?: Record<string, (name: string) => Promise<IconLibraryIconDefinition>>;
}

interface StuckIconElement extends HTMLElement {
  icon?: string;
  _legacy?: boolean;
  _loadIcon?: () => Promise<void>;
}

/**
 * HA renders the sidebar and dashboard before dashboard resources finish
 * loading, so <ha-icon icon="pk:..."> elements created before this module
 * evaluated fall back to legacy <iron-icon> and stay blank. Clear the flag
 * and re-run their loader (same workaround as custom-brand-icons).
 */
function refreshStuckIcons(): void {
  if (typeof document === "undefined") return;
  const stuck: StuckIconElement[] = [];
  const collect = (root: ParentNode): void => {
    let nodes: Element[];
    try {
      nodes = Array.from(root.querySelectorAll("*"));
    } catch {
      return;
    }
    for (const node of nodes) {
      const el = node as StuckIconElement;
      if (
        el.localName === "ha-icon" &&
        typeof el.icon === "string" &&
        el.icon.startsWith(`${ICON_SET_PREFIX}:`) &&
        el._legacy === true &&
        typeof el._loadIcon === "function"
      ) {
        stuck.push(el);
      }
      if (el.shadowRoot) collect(el.shadowRoot);
    }
  };
  try {
    collect(document);
    for (const el of stuck) {
      el._legacy = false;
      Promise.resolve(el._loadIcon!()).catch(() => {
        /* ignore */
      });
    }
  } catch {
    /* ignore */
  }
}

/** Register the icon set the same way custom-brand-icons does (new + legacy API). */
export function registerIconSet(): void {
  const w = window as unknown as CustomIconsWindow;
  w.customIcons = w.customIcons || {};
  if (!w.customIcons[ICON_SET_PREFIX]) {
    w.customIcons[ICON_SET_PREFIX] = { getIcon: getLibraryIcon, getIconList: getLibraryIconList };
  }
  w.customIconsets = w.customIconsets || {};
  if (!w.customIconsets[ICON_SET_PREFIX]) {
    w.customIconsets[ICON_SET_PREFIX] = getLibraryIcon;
  }
  refreshStuckIcons();
  setTimeout(refreshStuckIcons, 250);
  setTimeout(refreshStuckIcons, 1500);
}
