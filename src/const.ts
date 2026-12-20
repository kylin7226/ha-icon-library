export const CARD_VERSION = "0.1.1";
export const CARD_TYPE = "icon-library-icon";
export const PANEL_TAG = "icon-library-panel";
export const APP_SLUG = "ha-icon-library";
export const APP_NAME = "Icon Library";
export const APP_NAME_ZH = "图标库";

/** Directory inside the icon repository that holds the PNG sample images. */
export const ICON_DIR = "全部示例样图";
/** Optional local override directory served by Home Assistant (/config/www/icon-library). */
export const LOCAL_ICON_DIR = "/local/icon-library/";

export const DEFAULT_MIRRORS = [
  "https://cdn.jsdelivr.net/gh/kylin7226/mijia-product-icons@main/",
  "https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/",
];

export const DEFAULT_SIZE = 48;
export const DEFAULT_MODEL_ATTR = "model";
export const DEFAULT_MAX_ITEMS = 300;
export const DEFAULT_MAX_BYTES = 30 * 1024 * 1024;

/** Negative cache (missing variant) lifetime. */
export const MISS_TTL_MS = 6 * 60 * 60 * 1000;
/** svg-index.json cache lifetime. */
export const SVG_INDEX_TTL_MS = 12 * 60 * 60 * 1000;
/** manifest.json cache lifetime before a background revalidation is forced. */
export const MANIFEST_TTL_MS = 24 * 60 * 60 * 1000;
export const FETCH_TIMEOUT_MS = 15000;

export const DB_NAME = "icon-library-cache";
export const DB_VERSION = 1;
export const STORE_ICONS = "icons";
export const STORE_KV = "kv";

/** In-memory object URL cache size (per page). */
export const MEMORY_MAX = 200;

/** Native icon set (window.customIcons["pk"]) — chunks of traced monochrome paths. */
export const ICON_SET_PREFIX = "pk";
export const ICON_CHUNK_COUNT = 64;
export const ICON_SET_VIEWBOX = "0 0 96 96";

export const KV_MANIFEST = "manifest";
export const KV_SVG_INDEX = "svg-index";
export const negKey = (model: string, variant: string): string => `neg:${model}:${variant}`;
