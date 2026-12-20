import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { CARD_TYPE, DEFAULT_MAX_BYTES, DEFAULT_MAX_ITEMS, DEFAULT_MODEL_ATTR, DEFAULT_SIZE } from "./const";
import { ensureManifest, lookupName, onManifestChange } from "./manifest";
import { loadIcon } from "./loader";
import { normalizeMirrors, sanitizeModel } from "./resolver";
import type { HomeAssistant, IconExt, IconLibraryConfig, SvgMode } from "./types";

type LoadStatus = "idle" | "loading" | "ready" | "missing";

const SVG_MODES: SvgMode[] = ["auto", "prefer", "off"];

@customElement(`${CARD_TYPE}-editor`)
export class IconLibraryEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: IconLibraryConfig;

  private _onInput(ev: Event): void {
    const target = ev.target as HTMLInputElement | HTMLSelectElement | null;
    if (!target) return;
    const key = target.dataset.key as keyof IconLibraryConfig | undefined;
    if (!key) return;
    let value: unknown;
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      value = target.checked;
    } else if (target instanceof HTMLInputElement && target.type === "number") {
      const n = Number(target.value);
      value = Number.isFinite(n) && n > 0 ? n : undefined;
    } else {
      const raw = target.value.trim();
      value = raw === "" ? undefined : raw;
    }
    const next: Record<string, unknown> = { ...(this.config as unknown as Record<string, unknown>) };
    if (value === undefined) delete next[key];
    else next[key] = value;
    this.config = next as unknown as IconLibraryConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true })
    );
  }

  protected render() {
    if (!this.config) return nothing;
    const c = this.config;
    return html`
      <div class="form">
        <label>
          <span>Entity (optional)</span>
          <input
            type="text"
            data-key="entity"
            placeholder="light.desk"
            .value=${c.entity ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Model (optional, overrides entity)</span>
          <input
            type="text"
            data-key="model"
            placeholder="xiaomi.airp.mp5b"
            .value=${c.model ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Model attribute</span>
          <input
            type="text"
            data-key="model_attr"
            placeholder=${DEFAULT_MODEL_ATTR}
            .value=${c.model_attr ?? ""}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>Size (px)</span>
          <input
            type="number"
            min="8"
            max="512"
            data-key="size"
            .value=${c.size != null ? String(c.size) : ""}
            placeholder=${String(DEFAULT_SIZE)}
            @change=${this._onInput}
          />
        </label>
        <label>
          <span>SVG mode</span>
          <select data-key="svg_mode" @change=${this._onInput}>
            ${SVG_MODES.map(
              (mode) =>
                html`<option value=${mode} ?selected=${(c.svg_mode ?? "auto") === mode}>${mode}</option>`
            )}
          </select>
        </label>
        <label class="check">
          <input type="checkbox" data-key="show_name" .checked=${c.show_name === true} @change=${this._onInput} />
          <span>Show product name</span>
        </label>
      </div>
    `;
  }

  static get styles() {
    return css`
      .form {
        padding: 16px;
        display: grid;
        gap: 12px;
      }
      label {
        display: grid;
        gap: 4px;
        color: var(--primary-text-color, #212121);
        font-size: 14px;
      }
      label.check {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      input,
      select {
        padding: 8px;
        border: 1px solid var(--divider-color, #e0e0e0);
        border-radius: 4px;
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #212121);
        font-size: 14px;
      }
    `;
  }
}

@customElement(CARD_TYPE)
export class IconLibraryCard extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: IconLibraryConfig;

  @state() private _visible = false;
  @state() private _status: LoadStatus = "idle";
  @state() private _objectUrl: string | null = null;
  @state() private _ext: IconExt | null = null;
  @state() private _name: string | null = null;

  private _model: string | null = null;
  private _io?: IntersectionObserver;
  private _unsubManifest?: () => void;
  private _requestSeq = 0;
  private _manifestRequested = false;

  public setConfig(config: IconLibraryConfig): void {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    if (!config.model && !config.entity) {
      throw new Error("icon-library-icon: define either 'model' or 'entity'");
    }
    if (config.entity !== undefined && typeof config.entity !== "string") {
      throw new Error("icon-library-icon: 'entity' must be a string");
    }
    if (config.model !== undefined && sanitizeModel(config.model) === null) {
      throw new Error(`icon-library-icon: invalid model '${String(config.model)}'`);
    }
    if (config.size !== undefined && (typeof config.size !== "number" || !(config.size >= 8 && config.size <= 512))) {
      throw new Error("icon-library-icon: 'size' must be a number between 8 and 512");
    }
    if (config.svg_mode !== undefined && !SVG_MODES.includes(config.svg_mode)) {
      throw new Error("icon-library-icon: 'svg_mode' must be one of auto, prefer, off");
    }
    if (
      config.mirrors !== undefined &&
      (!Array.isArray(config.mirrors) || config.mirrors.some((m) => typeof m !== "string"))
    ) {
      throw new Error("icon-library-icon: 'mirrors' must be an array of URL strings");
    }
    this.config = config;
  }

  public getConfig(): IconLibraryConfig {
    return this.config;
  }

  public getEditor(): typeof IconLibraryEditor {
    return IconLibraryEditor;
  }

  public static getStubConfig(): IconLibraryConfig {
    return { type: `custom:${CARD_TYPE}`, model: "xiaomi.airp.mp5b", size: DEFAULT_SIZE };
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this._unsubManifest = onManifestChange(() => {
      this._refreshName();
    });
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._io?.disconnect();
    this._io = undefined;
    this._unsubManifest?.();
    this._unsubManifest = undefined;
  }

  protected firstUpdated(): void {
    if (typeof IntersectionObserver === "undefined") {
      this._visible = true;
      this._maybeLoad();
      return;
    }
    this._io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this._visible = true;
            this._io?.disconnect();
            this._io = undefined;
            this._maybeLoad();
          }
        }
      },
      { threshold: 0 }
    );
    this._io.observe(this);
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    // HA replaces `hass` on every state change; skip re-rendering unless the
    // resolved model actually changed.
    if (changed.size === 1 && changed.has("hass")) {
      return this._resolveModel() !== this._model;
    }
    return true;
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has("config") || changed.has("hass")) {
      const nextModel = this._resolveModel();
      if (nextModel !== this._model) {
        this._model = nextModel;
        this._requestSeq++;
        this._objectUrl = null;
        this._ext = null;
        this._status = nextModel ? "idle" : "missing";
        this._refreshName();
        if (this._visible) this._maybeLoad();
      }
    }
    if (this._model && !this._manifestRequested && this.config) {
      this._manifestRequested = true;
      void ensureManifest(this._mirrors()).then(() => this._refreshName());
    }
  }

  private _mirrors(): string[] {
    return normalizeMirrors({ mirrors: this.config?.mirrors, base_url: this.config?.base_url });
  }

  private _resolveModel(): string | null {
    const c = this.config;
    if (!c) return null;
    if (c.model) return sanitizeModel(c.model);
    if (c.entity) {
      const entity = this.hass?.states?.[c.entity];
      if (!entity) return null;
      const attr = c.model_attr || DEFAULT_MODEL_ATTR;
      return sanitizeModel(entity.attributes?.[attr]);
    }
    return null;
  }

  private _refreshName(): void {
    const model = this._model;
    this._name = model ? lookupName(model) : null;
  }

  private _maybeLoad(): void {
    if (!this._visible) return;
    const model = this._model;
    if (!model) {
      this._status = "missing";
      return;
    }
    if (this._status === "loading" || this._status === "ready") return;
    const seq = ++this._requestSeq;
    this._status = "loading";
    loadIcon({
      model,
      svgMode: this.config.svg_mode ?? "auto",
      mirrors: this._mirrors(),
      localFirst: this.config.local_first === true,
      caps: {
        maxItems: this.config.cache?.max_items ?? DEFAULT_MAX_ITEMS,
        maxBytes: this.config.cache?.max_bytes ?? DEFAULT_MAX_BYTES,
      },
    })
      .then((res) => {
        if (seq !== this._requestSeq) return;
        if (res.ok) {
          this._objectUrl = res.url;
          this._ext = res.ext;
          this._status = "ready";
        } else {
          this._objectUrl = null;
          this._ext = null;
          this._status = "missing";
        }
        this._refreshName();
      })
      .catch(() => {
        if (seq !== this._requestSeq) return;
        this._objectUrl = null;
        this._ext = null;
        this._status = "missing";
      });
  }

  protected render() {
    if (!this.config) return nothing;
    const size = this.config.size ?? DEFAULT_SIZE;
    const label = this._name ?? this._model ?? "";
    const ready = this._status === "ready" && !!this._objectUrl;
    return html`
      <ha-card>
        <div class="wrap">
          ${ready
            ? html`<img
                class="icon"
                src=${this._objectUrl!}
                alt=${label}
                width=${size}
                height=${size}
                draggable="false"
              />`
            : html`<div class="placeholder" style=${`width:${size}px;height:${size}px`} aria-hidden="true"></div>`}
          ${this.config.show_name ? html`<div class="name">${label}</div>` : nothing}
        </div>
      </ha-card>
    `;
  }

  static get styles() {
    return css`
      :host {
        display: block;
      }
      ha-card {
        overflow: hidden;
      }
      .wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 8px;
        box-sizing: border-box;
      }
      .icon {
        display: block;
        object-fit: contain;
        user-select: none;
      }
      .placeholder {
        display: block;
      }
      .name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        line-height: 1.3;
        text-align: center;
        color: var(--primary-text-color, #212121);
      }
    `;
  }
}

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, IconLibraryCard);
}
if (!customElements.get(`${CARD_TYPE}-editor`)) {
  customElements.define(`${CARD_TYPE}-editor`, IconLibraryEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "icon-library-icon": IconLibraryCard;
    "icon-library-icon-editor": IconLibraryEditor;
  }
  interface Window {
    customCards?: Array<Record<string, unknown>>;
  }
}
