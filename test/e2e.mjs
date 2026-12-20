#!/usr/bin/env node
// Headless-browser behaviour tests for ha-icon-library (icon set + panel + card).
// Runs against a local fixture server that mimics the icon repository
// (mirrors, svg/, 全部示例样图/, svg-index.json, manifest.json) and drives
// the built bundle in real Chrome via playwright-core.

import http from "node:http";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);
const SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" fill="#ff6900"/></svg>'
);

const MANIFEST_V1 = {
  version: "test-v1",
  generated_at: "2026-12-20T00:00:00.000Z",
  categories: ["照明", "环境电器"],
  brands: ["Yeelight", "小米出品"],
  icons: {
    "model-a": ["产品 A", 0, 0],
    "model-b": ["产品 B", 1, 1],
    "model-c": ["产品 C", 0, 0],
    "model-d": ["产品 D", 0, 0],
    "model-flag2": ["无图产品", 0, 0, 2],
  },
};
const MANIFEST_V2 = {
  ...MANIFEST_V1,
  version: "test-v2",
  icons: { ...MANIFEST_V1.icons, "model-a": ["产品 A 二代", 0, 0] },
};

const state = {
  svgIndex: "ok", // ok | missing | error
  svgIndexModels: new Set(), // models listed in svg-index.json
  svgModels: new Set(), // SVG files actually present
  pngModels: new Set(),
  manifest: MANIFEST_V1,
  offline: false,
  requests: [],
};

function resetState(over = {}) {
  state.svgIndex = "ok";
  state.svgIndexModels = new Set();
  state.svgModels = new Set();
  state.pngModels = new Set();
  state.manifest = MANIFEST_V1;
  state.offline = false;
  state.requests = [];
  Object.assign(state, over);
}

const PNG_DIR = "/mirror/全部示例样图/";

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let decoded = url.pathname;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    /* keep raw */
  }
  const send = (code, body, type = "text/plain; charset=utf-8") => {
    res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
    res.end(body);
  };

  if (decoded === "/test.html" || decoded === "/") {
    return send(
      200,
      `<!doctype html><html><head><meta charset="utf-8"><title>mijia test</title>
<script type="module" src="/bundle.js"></script></head>
<body style="margin:0"><div id="stage" style="height:100vh;overflow:auto;padding:8px"></div></body></html>`,
      "text/html; charset=utf-8"
    );
  }
  if (decoded === "/bundle.js") {
    try {
      const js = await readFile(path.join(DIST, "ha-icon-library.js"));
      return send(200, js, "text/javascript; charset=utf-8");
    } catch (e) {
      return send(500, String(e));
    }
  }
  if (decoded.startsWith("/icons/") && decoded.endsWith(".js")) {
    state.requests.push(decoded);
    try {
      const js = await readFile(path.join(DIST, decoded.slice(1)));
      return send(200, js, "text/javascript; charset=utf-8");
    } catch {
      return send(404, "not found");
    }
  }

  // Record everything below as a "network request" for assertions.
  state.requests.push(decoded);

  if (decoded === "/bundle-manifest.json") return send(404, "not found");
  if (decoded === "/manifest.json") {
    if (state.offline || !state.manifest) return send(404, "not found");
    return send(200, JSON.stringify(state.manifest), "application/json; charset=utf-8");
  }
  if (decoded === "/bad/manifest.json") return send(500, "boom");

  if (decoded.startsWith("/bad/")) return send(500, "boom");
  if (state.offline) return send(503, "offline");

  if (decoded === "/mirror/manifest.json") return send(404, "not found");
  if (decoded === "/mirror/svg-index.json") {
    if (state.svgIndex === "missing") return send(404, "not found");
    if (state.svgIndex === "error") return send(500, "boom");
    return send(
      200,
      JSON.stringify({ version: "t", models: [...state.svgIndexModels] }),
      "application/json; charset=utf-8"
    );
  }
  if (decoded.startsWith("/mirror/svg/") && decoded.endsWith(".svg")) {
    const model = decoded.slice("/mirror/svg/".length, -".svg".length);
    if (state.svgModels.has(model)) return send(200, SVG, "image/svg+xml");
    return send(404, "not found");
  }
  if (decoded.startsWith(PNG_DIR) && decoded.endsWith(".png")) {
    const model = decoded.slice(PNG_DIR.length, -".png".length);
    if (state.pngModels.has(model)) return send(200, PNG, "image/png");
    return send(404, "not found");
  }
  return send(404, "not found");
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const PORT = server.address().port;
const ORIGIN = `http://127.0.0.1:${PORT}`;

const results = [];
let pageErrors = [];
let consoleErrors = [];

function assert(cond, msg) {
  if (!cond) throw new Error(`assertion failed: ${msg}`);
}
function assertEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${msg}: expected ${e}, got ${a}`);
}

const iconReqs = () =>
  state.requests.filter(
    (p) =>
      p.startsWith("/mirror/svg/") ||
      p.startsWith("/mirror/全部示例样图/") ||
      p.startsWith("/bad/svg/") ||
      p.startsWith("/bad/全部示例样图/")
  );
const reqCount = (part) => state.requests.filter((p) => p.includes(part)).length;

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });

async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  const page = await ctx.newPage();
  pageErrors = [];
  consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  await page.goto(`${ORIGIN}/test.html`);
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  return { ctx, page };
}

async function addCard(page, config, { visible = true, hassStates = null } = {}) {
  return page.evaluate(
    ({ config, visible, hassStates }) => {
      const el = document.createElement("icon-library-icon");
      el.hass = { states: hassStates || {} };
      const full = { type: "custom:icon-library-icon", mirrors: [location.origin + "/mirror/"], ...config };
      el.setConfig(full);
      if (!visible) el.style.display = "none";
      document.getElementById("stage").appendChild(el);
      window.__cards = window.__cards || [];
      window.__cards.push(el);
      return window.__cards.length - 1;
    },
    { config, visible, hassStates }
  );
}

async function waitStatus(page, idx, status, timeout = 10000) {
  await page.waitForFunction(
    ({ idx, status }) => {
      const el = window.__cards?.[idx];
      return !!el && el._status === status;
    },
    { idx, status },
    { timeout }
  );
}

async function waitImage(page, idx, timeout = 10000) {
  await waitStatus(page, idx, "ready", timeout);
  await page.waitForFunction(
    (idx) => {
      const img = window.__cards?.[idx]?.shadowRoot?.querySelector("img.icon");
      return !!img && img.complete && img.naturalWidth > 0;
    },
    idx,
    { timeout }
  );
}

async function snapshot(page, idx) {
  return page.evaluate((i) => {
    const el = window.__cards[i];
    const sr = el.shadowRoot;
    const img = sr.querySelector("img.icon");
    const name = sr.querySelector(".name");
    const ph = sr.querySelector(".placeholder");
    return {
      status: el._status,
      ext: el._ext || null,
      src: img ? img.getAttribute("src") : null,
      alt: img ? img.getAttribute("alt") : null,
      width: img ? img.getAttribute("width") : null,
      name: name ? name.textContent : null,
      placeholder: ph ? { w: ph.style.width, h: ph.style.height } : null,
    };
  }, idx);
}

async function idbSnapshot(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open("icon-library-cache");
        req.onerror = () => resolve({ error: "open failed" });
        req.onsuccess = () => {
          const db = req.result;
          const out = { icons: [], kv: {} };
          if (!db.objectStoreNames.contains("icons")) {
            resolve(out);
            return;
          }
          const tx = db.transaction(["icons", "kv"], "readonly");
          const all = tx.objectStore("icons").getAll();
          all.onsuccess = () => {
            out.icons = all.result.map((e) => ({ model: e.model, ext: e.ext, size: e.size, source: e.source }));
          };
          const keys = tx.objectStore("kv").getAllKeys();
          keys.onsuccess = () => {
            for (const k of keys.result) {
              const g = tx.objectStore("kv").get(k);
              g.onsuccess = () => {
                const v = g.result;
                if (k === "manifest") out.kv.manifest = { version: v?.manifest?.version, fetchedAt: v?.fetchedAt };
                else if (k === "svg-index") out.kv.svgIndex = { state: v?.state, count: v?.models?.length };
                else if (String(k).startsWith("neg:")) out.kv[k] = v;
              };
            }
          };
          tx.oncomplete = () => resolve(out);
        };
      })
  );
}

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push({ name, ok: false, error: String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e) });
    console.log(`  ✗ ${name}\n      ${String(e.message || e)}`);
  }
}

console.log(`fixture server on ${ORIGIN}\n`);

// ---------------------------------------------------------------------------
await test("T1 registration, validation, editor and stub config", async () => {
  resetState();
  const { ctx, page } = await newPage();
  const info = await page.evaluate(() => {
    const card = customElements.get("icon-library-icon");
    const editor = customElements.get("icon-library-icon-editor");
    const customCards = (window.customCards || []).map((c) => c.type);
    const errors = {};
    const make = (cfg) => {
      const el = document.createElement("icon-library-icon");
      try {
        el.setConfig({ type: "custom:icon-library-icon", ...cfg });
        return "ok";
      } catch (e) {
        return e.message;
      }
    };
    errors.empty = make({});
    errors.badModel = make({ model: "bad/model" });
    errors.badSize = make({ model: "model-a", size: 4 });
    errors.badMode = make({ model: "model-a", svg_mode: "weird" });
    const stub = card.getStubConfig();
    const el = document.createElement("icon-library-icon");
    return {
      hasCard: !!card,
      hasEditor: !!editor,
      customCards,
      errors,
      stub,
      editorClass: el.getEditor() === editor,
      version: window.customCards?.length,
    };
  });
  assert(info.hasCard, "card element registered");
  assert(info.hasEditor, "editor element registered");
  assert(info.customCards.includes("icon-library-icon"), "customCards contains type");
  assert(typeof info.errors.empty === "string", "empty config throws");
  assert(typeof info.errors.badModel === "string", "invalid model throws");
  assert(typeof info.errors.badSize === "string", "invalid size throws");
  assert(typeof info.errors.badMode === "string", "invalid svg_mode throws");
  assertEq(info.stub.model, "xiaomi.airp.mp5b", "stub model");
  assert(info.editorClass, "getEditor returns editor class");

  // editor emits config-changed with updated model
  const editorResult = await page.evaluate(async () => {
    const ed = document.createElement("icon-library-icon-editor");
    ed.hass = { states: {} };
    ed.config = { type: "custom:icon-library-icon", model: "model-a", size: 48 };
    document.body.appendChild(ed);
    await ed.updateComplete;
    let received = null;
    ed.addEventListener("config-changed", (ev) => (received = ev.detail.config));
    const input = ed.shadowRoot.querySelector('input[data-key="model"]');
    input.value = "model-b";
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return { received, hasForm: !!ed.shadowRoot.querySelector(".form") };
  });
  assert(editorResult.hasForm, "editor renders form");
  assertEq(editorResult.received?.model, "model-b", "editor emits config-changed");
  assertEq(editorResult.received?.size, 48, "editor keeps other config keys");
  assertEq(pageErrors, [], "no page errors");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T2 SVG hit: only the SVG is requested", async () => {
  resetState({
    svgIndex: "ok",
    svgIndexModels: new Set(["model-a"]),
    svgModels: new Set(["model-a"]),
    pngModels: new Set(["model-a"]),
  });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-a", size: 64 });
  await waitImage(page, idx);
  const snap = await snapshot(page, idx);
  assertEq(snap.ext, "svg", "ext");
  assert(snap.src.startsWith("blob:"), "blob object url");
  assertEq(snap.width, "64", "size attribute");
  assertEq(iconReqs(), ["/mirror/svg/model-a.svg"], "only SVG requested");
  assertEq(reqCount("/mirror/svg-index.json"), 1, "svg-index requested once");
  assertEq(pageErrors, [], "no page errors");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T3 model without SVG in index: only PNG requested", async () => {
  resetState({ svgIndex: "ok", svgIndexModels: new Set(["model-a"]), pngModels: new Set(["model-b"]) });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-b" });
  await waitImage(page, idx);
  const snap = await snapshot(page, idx);
  assertEq(snap.ext, "png", "ext");
  assertEq(iconReqs(), ["/mirror/全部示例样图/model-b.png"], "only PNG requested");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T4 svg-index missing (404): goes straight to PNG, no SVG probe", async () => {
  resetState({ svgIndex: "missing", pngModels: new Set(["model-b"]) });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-b" });
  await waitImage(page, idx);
  const snap = await snapshot(page, idx);
  assertEq(snap.ext, "png", "ext");
  assertEq(iconReqs(), ["/mirror/全部示例样图/model-b.png"], "only PNG requested");
  assertEq(reqCount("/mirror/svg-index.json"), 1, "svg-index probe once");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T5 SVG listed but 404 -> falls back to PNG", async () => {
  resetState({ svgIndex: "ok", svgIndexModels: new Set(["model-c"]), pngModels: new Set(["model-c"]) });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-c" });
  await waitImage(page, idx);
  const snap = await snapshot(page, idx);
  assertEq(snap.ext, "png", "ext");
  assertEq(iconReqs(), ["/mirror/svg/model-c.svg", "/mirror/全部示例样图/model-c.png"], "SVG tried first then PNG");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T6 both missing -> blank placeholder, negative cache avoids repeats", async () => {
  resetState({ svgIndex: "ok", svgIndexModels: new Set(["model-d"]), pngModels: new Set() });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-d" });
  await waitStatus(page, idx, "missing");
  const snap = await snapshot(page, idx);
  assertEq(snap.src, null, "no img element");
  assertEq(snap.placeholder, { w: "48px", h: "48px" }, "blank placeholder keeps size");
  assertEq(iconReqs(), ["/mirror/svg/model-d.svg", "/mirror/全部示例样图/model-d.png"], "svg then png once");
  // second card in the same page -> served from the in-memory negative cache
  const idx2 = await addCard(page, { model: "model-d" });
  await waitStatus(page, idx2, "missing");
  await page.waitForTimeout(500);
  assertEq(iconReqs().length, 2, "no new requests for second card");
  // reload: IndexedDB negative cache prevents another probe
  await page.reload();
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  const idx3 = await addCard(page, { model: "model-d" });
  await waitStatus(page, idx3, "missing");
  await page.waitForTimeout(500);
  assertEq(iconReqs().length, 2, "no new requests after reload");
  const idb = await idbSnapshot(page);
  assert(idb.kv["neg:model-d:svg"] > Date.now(), "neg svg cached in IDB");
  assert(idb.kv["neg:model-d:png"] > Date.now(), "neg png cached in IDB");
  assertEq(idb.icons.length, 0, "nothing cached as icon");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T7 below-the-fold / hidden card does not fetch until visible", async () => {
  resetState({ svgIndex: "ok", pngModels: new Set(["model-a"]) });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, { model: "model-a" }, { visible: false });
  await page.waitForTimeout(800);
  assertEq(iconReqs().length, 0, "no icon request while hidden");
  assertEq((await snapshot(page, idx)).status, "idle", "still idle");
  await page.evaluate(() => {
    window.__cards[0].style.display = "block";
  });
  await waitImage(page, idx);
  assertEq(iconReqs(), ["/mirror/全部示例样图/model-a.png"], "fetched after becoming visible");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T8 IndexedDB cache: reload renders with zero icon requests", async () => {
  resetState({ svgIndex: "ok", pngModels: new Set(["model-a"]) });
  const { ctx, page } = await newPage();
  let idx = await addCard(page, { model: "model-a" });
  await waitImage(page, idx);
  assertEq(iconReqs().length, 1, "one request on first load");
  await page.reload();
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  idx = await addCard(page, { model: "model-a" });
  await waitImage(page, idx);
  const snap = await snapshot(page, idx);
  assert(snap.src.startsWith("blob:"), "renders from cached blob");
  assertEq(iconReqs().length, 1, "no additional icon request after reload");
  const idb = await idbSnapshot(page);
  assertEq(idb.icons.map((e) => e.model), ["model-a"], "IDB holds the icon");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T9 LRU eviction respects max_items", async () => {
  resetState({ svgIndex: "ok", pngModels: new Set(["model-a", "model-b", "model-c"]) });
  const { ctx, page } = await newPage();
  for (const model of ["model-a", "model-b", "model-c"]) {
    const idx = await addCard(page, { model, cache: { max_items: 2 } });
    await waitImage(page, idx);
  }
  const idb = await idbSnapshot(page);
  const models = idb.icons.map((e) => e.model);
  assert(models.length <= 2, `count ${models.length} <= max_items 2`);
  assert(!models.includes("model-a"), `oldest model-a evicted (have ${models.join(",")})`);
  assert(models.includes("model-c"), "newest kept");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T10 manifest name cache: fetch once, offline hit, background version refresh", async () => {
  resetState({ svgIndex: "ok", pngModels: new Set(["model-a"]), manifest: MANIFEST_V1 });
  const { ctx, page } = await newPage();
  let idx = await addCard(page, { model: "model-a", show_name: true });
  await waitImage(page, idx);
  await page.waitForFunction(() => window.__cards[0].shadowRoot.querySelector(".name")?.textContent === "产品 A");
  let snap = await snapshot(page, idx);
  assertEq(snap.name, "产品 A", "name shown from manifest");
  assertEq(snap.alt, "产品 A", "alt uses product name");
  assertEq(state.requests.filter((p) => p === "/manifest.json").length, 1, "bundle manifest fetched once");
  assertEq(reqCount("/mirror/manifest.json"), 1, "mirror manifest probed once");
  let idb = await idbSnapshot(page);
  assertEq(idb.kv.manifest?.version, "test-v1", "manifest persisted in IDB");

  // reload with manifest unavailable -> name still comes from IDB cache
  state.manifest = null;
  await page.reload();
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  idx = await addCard(page, { model: "model-a", show_name: true });
  await waitImage(page, idx);
  await page.waitForTimeout(400);
  snap = await snapshot(page, idx);
  assertEq(snap.name, "产品 A", "name from IDB cache while manifest fetch fails");
  assertEq(iconReqs().length, 1, "icon still served from IDB (no new icon request)");

  // publish a new manifest version -> background revalidation updates the rendered name
  state.manifest = MANIFEST_V2;
  await page.reload();
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  idx = await addCard(page, { model: "model-a", show_name: true });
  await waitImage(page, idx);
  await page.waitForFunction(
    () => window.__cards[0].shadowRoot.querySelector(".name")?.textContent === "产品 A 二代",
    null,
    { timeout: 8000 }
  );
  idb = await idbSnapshot(page);
  assertEq(idb.kv.manifest?.version, "test-v2", "manifest upgraded in IDB");
  assertEq(iconReqs().length, 1, "icon requests still 1 across reloads");

  // fully offline reload -> cached icon + cached name, no errors
  state.offline = true;
  await page.reload();
  await page.waitForFunction(() => !!customElements.get("icon-library-icon"));
  idx = await addCard(page, { model: "model-a", show_name: true });
  await waitImage(page, idx);
  snap = await snapshot(page, idx);
  assertEq(snap.name, "产品 A 二代", "offline name from cache");
  assert(snap.src.startsWith("blob:"), "offline icon from IDB");
  assertEq(iconReqs().length, 1, "no new icon requests while offline");
  assertEq(pageErrors, [], "no page errors");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T11 entity mode: model from entity attribute, missing entity blank", async () => {
  resetState({
    svgIndex: "ok",
    svgIndexModels: new Set(["model-a"]),
    svgModels: new Set(["model-a"]),
    pngModels: new Set(["model-b"]),
  });
  const { ctx, page } = await newPage();
  const hassStates = {
    "light.desk": { entity_id: "light.desk", state: "on", attributes: { model: "model-a" } },
    "light.b": { entity_id: "light.b", state: "on", attributes: { model: "model-b" } },
  };
  let idx = await addCard(page, { entity: "light.desk" }, { hassStates });
  await waitImage(page, idx);
  assertEq((await snapshot(page, idx)).ext, "svg", "entity model -> svg");
  idx = await addCard(page, { entity: "light.b", model_attr: "model" }, { hassStates });
  await waitImage(page, idx);
  assertEq((await snapshot(page, idx)).ext, "png", "entity model -> png");
  const before = iconReqs().length;
  idx = await addCard(page, { entity: "light.missing" }, { hassStates });
  await waitStatus(page, idx, "missing");
  const snap = await snapshot(page, idx);
  assertEq(snap.src, null, "missing entity renders blank");
  assertEq(iconReqs().length, before, "missing entity sends no request");
  // explicit model overrides entity
  idx = await addCard(page, { entity: "light.b", model: "model-a" }, { hassStates });
  await waitImage(page, idx);
  assertEq((await snapshot(page, idx)).ext, "svg", "model overrides entity");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T12 mirror fallback: failing mirror then working mirror", async () => {
  resetState({ svgIndex: "missing", pngModels: new Set(["model-b"]) });
  const { ctx, page } = await newPage();
  const idx = await addCard(page, {
    model: "model-b",
    mirrors: [`${ORIGIN}/bad/`, `${ORIGIN}/mirror/`],
  });
  await waitImage(page, idx);
  assertEq(
    iconReqs(),
    ["/bad/全部示例样图/model-b.png", "/mirror/全部示例样图/model-b.png"],
    "bad mirror tried first, then good mirror"
  );
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T13 svg_mode prefer / off", async () => {
  resetState({ svgIndex: "missing", svgModels: new Set(["model-a"]), pngModels: new Set(["model-a"]) });
  let { ctx, page } = await newPage();
  let idx = await addCard(page, { model: "model-a", svg_mode: "prefer" });
  await waitImage(page, idx);
  assertEq((await snapshot(page, idx)).ext, "svg", "prefer uses svg without index");
  assertEq(iconReqs(), ["/mirror/svg/model-a.svg"], "prefer: only svg requested");
  await ctx.close();

  resetState({
    svgIndex: "ok",
    svgIndexModels: new Set(["model-a"]),
    svgModels: new Set(["model-a"]),
    pngModels: new Set(["model-a"]),
  });
  ({ ctx, page } = await newPage());
  idx = await addCard(page, { model: "model-a", svg_mode: "off" });
  await waitImage(page, idx);
  assertEq((await snapshot(page, idx)).ext, "png", "off uses png");
  assertEq(iconReqs(), ["/mirror/全部示例样图/model-a.png"], "off: only png requested");
  assertEq(reqCount("/mirror/svg-index.json"), 0, "off: svg-index not fetched");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T14 concurrent cards for the same model share one request", async () => {
  resetState({ svgIndex: "missing", pngModels: new Set(["model-a"]) });
  const { ctx, page } = await newPage();
  const ids = await page.evaluate(() => {
    const out = [];
    window.__cards = [];
    for (let i = 0; i < 3; i++) {
      const el = document.createElement("icon-library-icon");
      el.hass = { states: {} };
      el.setConfig({ type: "custom:icon-library-icon", model: "model-a", mirrors: [location.origin + "/mirror/"] });
      document.getElementById("stage").appendChild(el);
      window.__cards.push(el);
      out.push(i);
    }
    return out;
  });
  for (const idx of ids) await waitImage(page, idx);
  assertEq(iconReqs(), ["/mirror/全部示例样图/model-a.png"], "deduped to one network request");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await test("T15 no-image flag (manifest flag=2) skips network entirely", async () => {
  resetState({ svgIndex: "missing", pngModels: new Set(["model-a"]) });
  const { ctx, page } = await newPage();
  let idx = await addCard(page, { model: "model-a", show_name: true });
  await waitImage(page, idx);
  await page.waitForFunction(() => window.__cards[0].shadowRoot.querySelector(".name")?.textContent === "产品 A");
  const before = iconReqs().length;
  idx = await addCard(page, { model: "model-flag2", show_name: true });
  await waitStatus(page, idx, "missing");
  await page.waitForTimeout(400);
  assertEq(iconReqs().length, before, "no request for a model flagged as having no image");
  const snap = await snapshot(page, idx);
  assertEq(snap.name, "无图产品", "name still shown");
  await ctx.close();
});

// ---------------------------------------------------------------------------
function bigManifest() {
  const icons = {};
  for (let i = 1; i <= 130; i++) {
    const n = String(i).padStart(3, "0");
    icons[`bulk.model.${n}`] = [`批量产品 ${n}`, i % 2, 0];
  }
  icons["bulk.noimg"] = ["无图设备", 0, 0, 2];
  return {
    version: "big-v1",
    generated_at: "2026-12-20T00:00:00.000Z",
    categories: ["照明", "环境电器"],
    brands: ["测试品牌"],
    icons,
  };
}

await test("P1 panel: search, category filter, pagination, lazy tiles, detail copy", async () => {
  const bm = bigManifest();
  const models = Object.keys(bm.icons).filter((m) => m.startsWith("bulk.model."));
  resetState({ svgIndex: "missing", pngModels: new Set(models), manifest: bm });
  const { ctx, page } = await newPage();
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: ORIGIN });
  await page.setViewportSize({ width: 900, height: 500 });
  await page.evaluate((origin) => {
    const el = document.createElement("icon-library-panel");
    el.hass = { states: {} };
    el.panel = { config: { mirrors: [origin + "/mirror/"] } };
    document.getElementById("stage").appendChild(el);
    window.__panel = el;
  }, ORIGIN);
  await page.waitForFunction(() => window.__panel?.shadowRoot?.querySelectorAll(".tile").length === 48, null, {
    timeout: 10000,
  });
  const sub = await page.evaluate(() => window.__panel.shadowRoot.querySelector(".sub").textContent);
  assert(sub.includes("131"), `total count shown (${sub})`);

  // lazy loading: only tiles visible in the viewport request icons
  await page.waitForTimeout(1200);
  const reqs1 = iconReqs().length;
  assert(reqs1 > 0, "visible tiles requested icons");
  assert(reqs1 < 48, `only visible tiles requested (${reqs1} < 48)`);

  // load more -> 120 tiles
  await page.locator("icon-library-panel .more .btn").click();
  await page.waitForFunction(() => window.__panel.shadowRoot.querySelectorAll(".tile").length === 96);

  // search by product name
  await page.locator("icon-library-panel .search").fill("批量产品 12");
  await page.waitForFunction(
    () => window.__panel.shadowRoot.querySelector(".stats").textContent.includes("找到 12 个图标"),
    null,
    { timeout: 5000 }
  );
  assertEq(await page.locator("icon-library-panel .tile").count(), 12, "search matches 12 tiles (012, 112, 120-129)");

  // search by model
  await page.locator("icon-library-panel .search").fill("bulk.model.129");
  await page.waitForFunction(() => window.__panel.shadowRoot.querySelectorAll(".tile").length === 1);

  // clear search, filter by category chip
  await page.locator("icon-library-panel .clear").click();
  await page.locator("icon-library-panel .chip", { hasText: "环境电器" }).click();
  await page.waitForFunction(
    () => window.__panel.shadowRoot.querySelector(".stats").textContent.includes("找到 65 个图标"),
    null,
    { timeout: 5000 }
  );

  // detail sheet + copy YAML
  await page.locator("icon-library-panel .tile").first().click();
  await page.waitForFunction(() => !!window.__panel.shadowRoot.querySelector(".sheet"));
  const detail = await page.evaluate(() => {
    const sheet = window.__panel.shadowRoot.querySelector(".sheet");
    return {
      name: sheet.querySelector(".detail-name").textContent,
      snippet: sheet.querySelector(".snippet").textContent,
      model: sheet.querySelector(".mono").textContent,
    };
  });
  assert(detail.model.startsWith("bulk.model."), `detail shows model (${detail.model})`);
  assert(detail.snippet.includes(`model: ${detail.model}`), "YAML snippet contains model");
  await page.locator("icon-library-panel .sheet .btn.primary").click();
  await page.waitForTimeout(250);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assertEq(clip, detail.snippet, "clipboard contains YAML snippet");
  const btnText = await page.locator("icon-library-panel .sheet .btn.primary").textContent();
  assert(btnText.includes("已复制"), `copy feedback shown (${btnText.trim()})`);

  await page.locator("icon-library-panel .sheet .close").click();
  await page.waitForFunction(() => !window.__panel.shadowRoot.querySelector(".sheet"));

  // load remaining 5 of the 65 filtered results
  await page.locator("icon-library-panel .more .btn").click();
  await page.waitForFunction(() => window.__panel.shadowRoot.querySelectorAll(".tile").length === 65);
  const endText = await page.evaluate(() => window.__panel.shadowRoot.querySelector(".more").textContent);
  assert(endText.includes("已显示全部 65 个图标"), `end text (${endText.trim()})`);
  assertEq(pageErrors, [], "no page errors");
  await ctx.close();
});

// ---------------------------------------------------------------------------
function fnv1a32(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

await test("T16 native icon set: customIcons registration, picker list, lazy chunk load", async () => {
  const iconManifest = {
    version: "iconset-v1",
    generated_at: "2026-12-20T00:00:00.000Z",
    categories: ["环境电器"],
    brands: ["小米出品"],
    icons: {
      "xiaomi.airp.mp5b": ["米家空气净化器 5", 0, 0],
      "no.such.model": ["不存在型号", 0, 0],
      "no.img.model": ["无图型号", 0, 0, 2],
    },
  };
  resetState({ svgIndex: "missing", manifest: iconManifest });
  const { ctx, page } = await newPage();
  const list = await page.evaluate(async () => {
    const set = window.customIcons?.pk;
    const legacy = typeof window.customIconsets?.pk;
    const items = set ? await set.getIconList() : [];
    return { hasSet: !!set, getIcon: typeof set?.getIcon, getIconList: typeof set?.getIconList, legacy, items };
  });
  assert(list.hasSet && list.getIcon === "function" && list.getIconList === "function", "customIcons.pk registered");
  assert(list.legacy === "function", "legacy customIconsets.pk registered");
  const names = list.items.map((i) => i.name).sort();
  assertEq(names, ["no.such.model", "xiaomi.airp.mp5b"], "icon list excludes flag=2 models");
  const airp = list.items.find((i) => i.name === "xiaomi.airp.mp5b");
  assertEq(airp.keywords, ["米家空气净化器 5", "环境电器", "小米出品"], "keywords carry name/category/brand");
  assertEq(state.requests.filter((p) => p.startsWith("/icons/")).length, 0, "getIconList does not load icon chunks");

  const idx = fnv1a32("xiaomi.airp.mp5b") % 64;
  const got = await page.evaluate(async () => {
    const def = await window.customIcons.pk.getIcon("xiaomi.airp.mp5b");
    const again = await window.customIcons.pk.getIcon("xiaomi.airp.mp5b");
    const missing = await window.customIcons.pk.getIcon("zzz.unknown.model");
    const bad = await window.customIcons.pk.getIcon("bad/model");
    return { def, again, missing, bad };
  });
  assert(got.def.path.length > 30 && got.def.path.startsWith("M"), `traced path returned (${got.def.path.length} chars)`);
  assertEq(got.def.viewBox, "0 0 96 96", "viewBox");
  assertEq(got.again.path, got.def.path, "second call returns same path");
  assertEq(got.missing.path, "", "unknown icon returns empty path");
  assertEq(got.bad.path, "", "invalid icon name returns empty path");
  const chunkReqs = state.requests.filter((p) => p.startsWith("/icons/"));
  const unknownIdx = fnv1a32("zzz.unknown.model") % 64;
  assertEq(chunkReqs, [`/icons/icon-${idx}.js`, `/icons/icon-${unknownIdx}.js`], "each bucket chunk loaded once on demand");
  assertEq(chunkReqs.filter((p) => p === `/icons/icon-${idx}.js`).length, 1, "cached chunk not re-fetched on second call");
  assertEq(pageErrors, [], "no page errors");
  await ctx.close();
});

// ---------------------------------------------------------------------------
await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) {
  for (const f of failed) console.log(`FAILED: ${f.name}\n  ${f.error}`);
  process.exit(1);
}
