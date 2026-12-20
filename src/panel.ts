import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { CARD_TYPE, DEFAULT_MIRRORS, ICON_DIR, ICON_SET_PREFIX } from "./const";
import { ensureManifest, getManifestSync, onManifestChange } from "./manifest";
import { normalizeMirrors } from "./resolver";
import type { HomeAssistant, Manifest, ManifestEntry, IconLibraryConfig } from "./types";

const PAGE_SIZE = 48;

interface IconRow {
  model: string;
  name: string;
  cat: number;
  brand: number;
  flag?: number;
  search: string;
}

@customElement("icon-library-panel")
export class IconLibraryPanel extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @property({ type: Boolean }) public narrow = false;
  @property({ attribute: false }) public panel?: unknown;

  @state() private _queryInput = "";
  @state() private _query = "";
  @state() private _category = -1;
  @state() private _limit = PAGE_SIZE;
  @state() private _manifestVersion = 0;
  @state() private _manifestReady = false;
  @state() private _manifestError = false;
  @state() private _selected: string | null = null;
  @state() private _copied: string | null = null;

  private _rows: IconRow[] | null = null;
  private _rowsVersion = "";
  private _filteredCache: { key: string; list: IconRow[] } | null = null;
  private _debounce?: number;
  private _unsubManifest?: () => void;
  private _copyTimer?: number;

  public connectedCallback(): void {
    super.connectedCallback();
    this._unsubManifest = onManifestChange(() => {
      this._manifestVersion++;
      this._syncManifestState();
    });
    this._loadManifest();
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubManifest?.();
    this._unsubManifest = undefined;
    if (this._debounce) window.clearTimeout(this._debounce);
    if (this._copyTimer) window.clearTimeout(this._copyTimer);
  }

  /** Mirrors can be overridden through panel_custom's `config.mirrors`. */
  private _mirrors(): string[] {
    const cfg = (this.panel as { config?: { mirrors?: unknown; base_url?: unknown } } | undefined)?.config;
    const mirrors = Array.isArray(cfg?.mirrors) ? (cfg!.mirrors as string[]).filter((m) => typeof m === "string") : [];
    const baseUrl = typeof cfg?.base_url === "string" ? cfg.base_url : undefined;
    if (mirrors.length || baseUrl) return normalizeMirrors({ mirrors, base_url: baseUrl });
    return DEFAULT_MIRRORS;
  }

  private _loadManifest(): void {
    this._manifestError = false;
    ensureManifest(this._mirrors())
      .then((m) => {
        this._manifestReady = true;
        if (!m) this._manifestError = true;
        this._manifestVersion++;
      })
      .catch(() => {
        this._manifestReady = true;
        this._manifestError = true;
      });
  }

  private _syncManifestState(): void {
    const m = getManifestSync();
    this._manifestReady = true;
    this._manifestError = !m;
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    // HA updates `hass` frequently; the panel content does not depend on it.
    if (changed.size === 1 && changed.has("hass")) return false;
    return true;
  }

  private _rowsFor(manifest: Manifest): IconRow[] {
    if (this._rows && this._rowsVersion === manifest.version) return this._rows;
    const rows: IconRow[] = [];
    for (const [model, entry] of Object.entries(manifest.icons)) {
      const name = entry[0];
      const cat = entry[1];
      const brand = entry[2];
      const flag = entry[3];
      const catName = manifest.categories[cat] ?? "";
      const brandName = manifest.brands[brand] ?? "";
      rows.push({
        model,
        name,
        cat,
        brand,
        flag,
        search: `${name} ${model} ${catName} ${brandName}`.toLowerCase(),
      });
    }
    this._rows = rows;
    this._rowsVersion = manifest.version;
    this._filteredCache = null;
    return rows;
  }

  private _filtered(manifest: Manifest): IconRow[] {
    const key = `${manifest.version}|${this._category}|${this._query}`;
    if (this._filteredCache && this._filteredCache.key === key) return this._filteredCache.list;
    const terms = this._query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = this._rowsFor(manifest).filter((row) => {
      if (this._category >= 0 && row.cat !== this._category) return false;
      for (const term of terms) {
        if (!row.search.includes(term)) return false;
      }
      return true;
    });
    this._filteredCache = { key, list };
    return list;
  }

  private _onSearchInput(ev: Event): void {
    const value = (ev.target as HTMLInputElement).value;
    this._queryInput = value;
    if (this._debounce) window.clearTimeout(this._debounce);
    this._debounce = window.setTimeout(() => {
      this._query = value;
      this._limit = PAGE_SIZE;
    }, 150);
  }

  private _clearSearch(): void {
    if (this._debounce) window.clearTimeout(this._debounce);
    this._queryInput = "";
    this._query = "";
    this._limit = PAGE_SIZE;
  }

  private _selectCategory(idx: number): void {
    this._category = idx;
    this._limit = PAGE_SIZE;
  }

  private _loadMore(): void {
    this._limit += PAGE_SIZE;
  }

  private _openDetail(model: string): void {
    this._selected = model;
    this._copied = null;
  }

  private _closeDetail(): void {
    this._selected = null;
    this._copied = null;
  }

  private _tileConfig(model: string): IconLibraryConfig {
    return { type: `custom:${CARD_TYPE}`, model, size: 56, show_name: true, mirrors: this._mirrors() };
  }

  private _yamlFor(model: string): string {
    return `type: custom:${CARD_TYPE}\nmodel: ${model}\nshow_name: true\nsize: 64`;
  }

  private _imageUrl(model: string): string {
    return `${this._mirrors()[0]}${encodeURIComponent(ICON_DIR)}/${encodeURIComponent(model)}.png`;
  }

  private async _copy(kind: string, text: string): Promise<void> {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    this._copied = ok ? kind : `error:${kind}`;
    if (this._copyTimer) window.clearTimeout(this._copyTimer);
    this._copyTimer = window.setTimeout(() => {
      this._copied = null;
    }, 1600);
  }

  private _renderDetail(manifest: Manifest) {
    const model = this._selected;
    if (!model) return nothing;
    const entry: ManifestEntry | undefined = manifest.icons[model];
    const name = entry?.[0] ?? model;
    const catName = entry ? (manifest.categories[entry[1]] ?? "") : "";
    const brandName = entry ? (manifest.brands[entry[2]] ?? "") : "";
    const flag = entry?.[3];
    const flagText = flag === 1 ? "官网已移除（保留样图）" : flag === 2 ? "暂无样图" : "";
    const cfg: IconLibraryConfig = {
      type: `custom:${CARD_TYPE}`,
      model,
      size: 144,
      show_name: false,
      mirrors: this._mirrors(),
    };
    return html`
      <div class="overlay" @click=${this._closeDetail}>
        <div class="sheet" role="dialog" aria-modal="true" aria-label=${name} @click=${(e: Event) => e.stopPropagation()}>
          <button class="close" aria-label="关闭" @click=${this._closeDetail}>✕</button>
          <div class="preview">
            <icon-library-icon .hass=${this.hass} .config=${cfg}></icon-library-icon>
          </div>
          <div class="detail-name">${name}</div>
          <dl class="meta-list">
            <dt>型号</dt>
            <dd class="mono">${model}</dd>
            <dt>大类</dt>
            <dd>${catName || "—"}</dd>
            <dt>品牌</dt>
            <dd>${brandName || "—"}</dd>
            ${flagText ? html`<dt>状态</dt><dd>${flagText}</dd>` : nothing}
          </dl>
          <div class="actions">
            <button class="btn primary" @click=${() => this._copy("yaml", this._yamlFor(model))}>
              ${this._copied === "yaml" ? "已复制 YAML" : "复制 YAML"}
            </button>
            <button class="btn" @click=${() => this._copy("model", model)}>
              ${this._copied === "model" ? "已复制型号" : "复制型号"}
            </button>
            <button class="btn" @click=${() => this._copy("icon", `${ICON_SET_PREFIX}:${model}`)}>
              ${this._copied === "icon" ? "已复制图标值" : "复制图标值"}
            </button>
            <button class="btn" @click=${() => this._copy("url", this._imageUrl(model))}>
              ${this._copied === "url" ? "已复制图片地址" : "复制图片地址"}
            </button>
          </div>
          ${this._copied?.startsWith("error:")
            ? html`<div class="copy-error">复制失败，请手动选择文本复制</div>`
            : nothing}
          <pre class="snippet">${this._yamlFor(model)}</pre>
        </div>
      </div>
    `;
  }

  protected render() {
    const manifest = getManifestSync();
    return html`
      <div class="panel">
        <header class="topbar">
          <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
          <div class="titles">
            <h1>图标库</h1>
            <span class="sub">
              ${manifest
                ? `共 ${Object.keys(manifest.icons).length} 个图标 · 版本 ${manifest.version}`
                : "按需加载 · 本地缓存"}
            </span>
          </div>
        </header>

        ${!manifest
          ? html`
              <div class="state">
                ${this._manifestReady && this._manifestError
                  ? html`
                      <p>图标名称清单加载失败，请检查网络或镜像设置。</p>
                      <button class="btn primary" @click=${() => this._loadManifest()}>重试</button>
                    `
                  : html`<p>正在加载图标名称清单…</p>`}
              </div>
            `
          : html`
              <div class="toolbar">
                <div class="searchbox">
                  <span class="search-icon" aria-hidden="true">⌕</span>
                  <input
                    class="search"
                    type="search"
                    placeholder="搜索名称 / 型号 / 大类 / 品牌，例如：空气净化器、yeelink.light、照明"
                    aria-label="搜索图标"
                    .value=${this._queryInput}
                    @input=${this._onSearchInput}
                  />
                  ${this._queryInput
                    ? html`<button class="clear" aria-label="清空搜索" @click=${this._clearSearch}>✕</button>`
                    : nothing}
                </div>
                <div class="chips" role="tablist" aria-label="大类">
                  <button
                    class="chip ${this._category === -1 ? "active" : ""}"
                    @click=${() => this._selectCategory(-1)}
                  >
                    全部
                  </button>
                  ${manifest.categories.map(
                    (cat, idx) => html`
                      <button
                        class="chip ${this._category === idx ? "active" : ""}"
                        @click=${() => this._selectCategory(idx)}
                      >
                        ${cat}
                      </button>
                    `
                  )}
                </div>
              </div>
              ${this._renderGrid(manifest)} ${this._renderDetail(manifest)}
            `}
      </div>
    `;
  }

  private _renderGrid(manifest: Manifest) {
    const list = this._filtered(manifest);
    const shown = list.slice(0, this._limit);
    return html`
      <div class="stats">
        <span>找到 <strong>${list.length}</strong> 个图标${list.length > shown.length ? `，已显示 ${shown.length} 个` : ""}</span>
        ${list.length === 0
          ? html`<button class="link" @click=${this._clearSearch}>清空搜索条件</button>`
          : nothing}
      </div>
      ${list.length === 0
        ? html`<div class="state"><p>没有匹配的图标，换个关键词或大类试试。</p></div>`
        : html`
            <div class="grid">
              ${shown.map(
                (row) => html`
                  <button
                    class="tile"
                    data-model=${row.model}
                    aria-label=${`${row.name} ${row.model}`}
                    @click=${() => this._openDetail(row.model)}
                  >
                    <icon-library-icon .hass=${this.hass} .config=${this._tileConfig(row.model)}></icon-library-icon>
                  </button>
                `
              )}
            </div>
            ${list.length > shown.length
              ? html`
                  <div class="more">
                    <button class="btn" @click=${this._loadMore}>
                      加载更多（剩余 ${list.length - shown.length} 个）
                    </button>
                  </div>
                `
              : html`<div class="more end">已显示全部 ${list.length} 个图标</div>`}
          `}
    `;
  }

  static get styles() {
    return css`
      :host {
        display: block;
        height: 100%;
        background: var(--primary-background-color, #fafafa);
        color: var(--primary-text-color, #212121);
      }
      .panel {
        box-sizing: border-box;
        max-width: 1280px;
        margin: 0 auto;
        padding: 0 16px 32px;
      }
      .topbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 0 4px;
      }
      .titles {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      h1 {
        margin: 0;
        font-size: 20px;
        font-weight: 500;
        line-height: 1.3;
      }
      .sub {
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
      }
      .toolbar {
        position: sticky;
        top: 0;
        z-index: 5;
        background: var(--primary-background-color, #fafafa);
        padding: 8px 0 10px;
        display: grid;
        gap: 8px;
      }
      .searchbox {
        position: relative;
        display: flex;
        align-items: center;
      }
      .search-icon {
        position: absolute;
        left: 12px;
        font-size: 18px;
        color: var(--secondary-text-color, #727272);
        pointer-events: none;
      }
      .search {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 36px 10px 34px;
        border-radius: 10px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 14px;
        outline: none;
      }
      .search:focus {
        border-color: var(--primary-color, #03a9f4);
      }
      .clear {
        position: absolute;
        right: 6px;
        border: 0;
        background: transparent;
        color: var(--secondary-text-color, #727272);
        cursor: pointer;
        font-size: 14px;
        padding: 6px 8px;
      }
      .chips {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding-bottom: 2px;
        scrollbar-width: thin;
      }
      .chip {
        flex: 0 0 auto;
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 13px;
        cursor: pointer;
        white-space: nowrap;
      }
      .chip.active {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .stats {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
        padding: 4px 0 8px;
      }
      .link {
        border: 0;
        background: none;
        color: var(--primary-color, #03a9f4);
        cursor: pointer;
        font-size: 12px;
        padding: 0;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
        gap: 8px;
      }
      .tile {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: inherit;
        cursor: pointer;
        border-radius: var(--ha-card-border-radius, 12px);
      }
      .tile:focus-visible {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: 2px;
      }
      .tile:hover {
        filter: brightness(0.97);
      }
      .more {
        display: flex;
        justify-content: center;
        padding: 16px 0 4px;
        font-size: 12px;
        color: var(--secondary-text-color, #727272);
      }
      .state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 48px 16px;
        color: var(--secondary-text-color, #727272);
        font-size: 14px;
      }
      .btn {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, #e0e0e0);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 13px;
        cursor: pointer;
      }
      .btn.primary {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 20;
        background: rgba(0, 0, 0, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .sheet {
        position: relative;
        width: min(420px, 100%);
        max-height: 90vh;
        overflow: auto;
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        border-radius: 16px;
        padding: 20px 20px 16px;
        box-sizing: border-box;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
      }
      .close {
        position: absolute;
        top: 10px;
        right: 10px;
        border: 0;
        background: transparent;
        color: var(--secondary-text-color, #727272);
        font-size: 16px;
        cursor: pointer;
        padding: 6px 8px;
      }
      .preview {
        display: flex;
        justify-content: center;
        padding: 8px 0 4px;
      }
      .detail-name {
        text-align: center;
        font-size: 16px;
        font-weight: 500;
        margin: 4px 0 12px;
        line-height: 1.4;
      }
      .meta-list {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 6px 12px;
        margin: 0 0 14px;
        font-size: 13px;
      }
      .meta-list dt {
        color: var(--secondary-text-color, #727272);
      }
      .meta-list dd {
        margin: 0;
        word-break: break-all;
      }
      .mono {
        font-family: var(--code-font-family, monospace);
        font-size: 12px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: center;
      }
      .copy-error {
        margin-top: 8px;
        text-align: center;
        font-size: 12px;
        color: var(--error-color, #db4437);
      }
      .snippet {
        margin: 12px 0 0;
        padding: 10px 12px;
        border-radius: 8px;
        background: var(--secondary-background-color, #f5f5f5);
        color: var(--primary-text-color, #212121);
        font-family: var(--code-font-family, monospace);
        font-size: 12px;
        line-height: 1.5;
        overflow-x: auto;
        white-space: pre;
      }
    `;
  }
}

if (!customElements.get("icon-library-panel")) {
  customElements.define("icon-library-panel", IconLibraryPanel);
}

declare global {
  interface HTMLElementTagNameMap {
    "icon-library-panel": IconLibraryPanel;
  }
}
