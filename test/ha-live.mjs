#!/usr/bin/env node
// Live end-to-end check against a running Home Assistant instance.
// Requires HA_URL (default http://127.0.0.1:8123), HA_TOKEN (long-lived JWT)
// and a dashboard already created with cards using custom:icon-library-icon.
//
//   HA_TOKEN=... node test/ha-live.mjs /mijia-icon-test
//
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ART = path.join(ROOT, "test", "artifacts");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const HA_URL = process.env.HA_URL || "http://127.0.0.1:8123";
const TOKEN = process.env.HA_TOKEN;
const PATHNAME = process.argv[2] || "/mijia-icon-test";

if (!TOKEN) {
  console.error("HA_TOKEN is required");
  process.exit(1);
}
await mkdir(ART, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();

const requests = [];
const responses = [];
const consoleErrors = [];
const pageErrors = [];
page.on("request", (req) => requests.push(req.url()));
page.on("response", (res) => responses.push({ url: res.url(), status: res.status() }));
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text());
});
page.on("pageerror", (e) => pageErrors.push(String(e)));

const origin = new URL(HA_URL).origin;
await page.addInitScript(
  ({ token, origin }) => {
    localStorage.setItem(
      "hassTokens",
      JSON.stringify({
        hassUrl: origin,
        clientId: `${origin}/`,
        expires: Date.now() + 365 * 24 * 3600 * 1000,
        refresh_token: "",
        access_token: token,
      })
    );
  },
  { token: TOKEN, origin }
);

const iconRequests = () =>
  requests.filter((u) => u.includes("mijia-product-icons") && (u.includes(".png") || u.includes(".svg")));
const isIconAsset = (u) =>
  (u.includes("/svg/") && u.endsWith(".svg")) ||
  (u.includes("%E5%85%A8%E9%83%A8%E7%A4%BA%E4%BE%8B%E6%A0%B7%E5%9B%BE") && u.includes(".png")) ||
  (decodeURIComponentSafe(u).includes("/全部示例样图/") && u.includes(".png"));

function decodeURIComponentSafe(u) {
  try {
    return decodeURIComponent(u);
  } catch {
    return u;
  }
}

const DEEP_CARDS = `(() => {
  const out = [];
  const walk = (root) => {
    for (const el of root.querySelectorAll("icon-library-icon")) out.push(el);
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) walk(el.shadowRoot);
  };
  walk(document);
  return out;
})()`;

async function waitCards(expectedImages, timeout = 30000) {
  await page.waitForFunction(
    ({ expectedImages, deep }) => {
      const cards = eval(deep);
      if (!cards.length) return false;
      const imgs = cards.filter((c) => c.shadowRoot?.querySelector("img.icon"));
      return (
        imgs.length >= expectedImages &&
        imgs.every((c) => {
          const img = c.shadowRoot.querySelector("img.icon");
          return img.complete && img.naturalWidth > 0;
        })
      );
    },
    { expectedImages, deep: DEEP_CARDS },
    { timeout }
  );
}

async function collect() {
  return page.evaluate((deep) => {
    const cards = eval(deep);
    return cards.map((el) => {
      const sr = el.shadowRoot;
      const img = sr?.querySelector("img.icon");
      const name = sr?.querySelector(".name");
      return {
        model: el._model,
        status: el._status,
        ext: el._ext,
        src: img ? img.getAttribute("src")?.slice(0, 5) : null,
        natural: img ? `${img.naturalWidth}x${img.naturalHeight}` : null,
        alt: img?.getAttribute("alt") || null,
        name: name?.textContent || null,
        placeholder: !!sr?.querySelector(".placeholder"),
      };
    });
  }, DEEP_CARDS);
}

const started = Date.now();
await page.goto(`${origin}${PATHNAME}`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForFunction(() => !!customElements.get("icon-library-icon"), null, { timeout: 30000 });
console.log(`bundle registered after ${Date.now() - started} ms`);
await waitCards(5);
await page.waitForTimeout(1500);

const first = await collect();
console.log("\n== first load ==");
for (const c of first) console.log(JSON.stringify(c));
const firstIconReqs = requests.filter(isIconAsset);
console.log("\nicon asset requests on first load:", firstIconReqs.length);
for (const u of firstIconReqs) console.log("  ", decodeURIComponentSafe(u));

const resourceReqs = requests.filter((u) => u.includes("/local/community/ha-icon-library/"));
console.log("\nplugin resource requests:", resourceReqs.map(decodeURIComponentSafe));

await page.screenshot({ path: path.join(ART, "ha-live-first-load.png"), fullPage: true });

// ---- reload: icons and names must come from IndexedDB (no CDN icon requests) ----
const beforeReload = requests.length;
await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForFunction(() => !!customElements.get("icon-library-icon"), null, { timeout: 30000 });
await waitCards(5);
await page.waitForTimeout(1500);
const afterReloadIconReqs = requests.slice(beforeReload).filter(isIconAsset);
const second = await collect();
console.log("\n== after reload ==");
for (const c of second) console.log(JSON.stringify(c));
console.log("icon asset requests after reload:", afterReloadIconReqs.length);
for (const u of afterReloadIconReqs) console.log("  ", decodeURIComponentSafe(u));
console.log("manifest requests after reload:", requests.slice(beforeReload).filter((u) => u.includes("manifest.json")).map(decodeURIComponentSafe));

await page.screenshot({ path: path.join(ART, "ha-live-after-reload.png"), fullPage: true });

const filteredConsole = consoleErrors.filter((e) => !e.includes("Failed to load resource"));
console.log("\nconsole errors (filtered):", filteredConsole);
console.log("page errors:", pageErrors);

// ---- assertions ----
const problems = [];
const byModel = Object.fromEntries(first.map((c) => [c.model, c]));
if (!byModel["yeelink.light.ceil65"] || byModel["yeelink.light.ceil65"].status !== "ready") problems.push("entity card not ready");
if (byModel["xiaomi.airp.mp5b"]?.ext !== "png") problems.push("airp.mp5b should be png");
if (byModel["xiaomi.airp.mp5b"]?.name !== "米家空气净化器 5") problems.push("airp.mp5b name mismatch");
if (byModel["zhimi.heater.za1"]?.name !== "智米电暖器智能版") problems.push("zhimi.heater.za1 name mismatch");
if (byModel["lumi.gateway.mgl03"]?.name !== "小米智能多模网关") problems.push("lumi.gateway.mgl03 name mismatch");
if (byModel["no.such.model"]?.status !== "missing" || !byModel["no.such.model"]?.placeholder) problems.push("unknown model should be blank placeholder");
if (first.some((c) => c.status === "ready" && c.src !== "blob:")) problems.push("img not using blob url");
const knownModels = ["yeelink.light.ceil65", "xiaomi.airp.mp5b", "zhimi.heater.za1", "lumi.gateway.mgl03", "yeelink.light.ceil66"];
const knownIconReqs = firstIconReqs.filter((u) => !u.includes("no.such.model"));
if (knownIconReqs.length < 5) problems.push(`expected at least 5 icon requests for known models, got ${knownIconReqs.length}`);
if (firstIconReqs.some((u) => u.includes("/svg/"))) problems.push("unexpected SVG request when svg-index is absent");
for (const m of knownModels) {
  const okResp = responses.filter((r) => isIconAsset(r.url) && decodeURIComponentSafe(r.url).includes(`/${m}.png`) && r.status === 200);
  if (okResp.length !== 1) problems.push(`${m}: expected exactly one successful icon response, got ${okResp.length}`);
}
if (afterReloadIconReqs.length !== 0) problems.push(`expected 0 icon requests after reload, got ${afterReloadIconReqs.length}`);
if (second.filter((c) => c.status === "ready").length !== 5) problems.push("after reload not all icons rendered");
if (second.some((c) => c.name && first.find((f) => f.model === c.model)?.name !== c.name)) problems.push("names differ after reload");
if (pageErrors.length) problems.push(`page errors: ${pageErrors.join(" | ")}`);
if (filteredConsole.length) problems.push(`console errors: ${filteredConsole.join(" | ")}`);

await browser.close();
if (problems.length) {
  console.log("\nFAILED:");
  for (const p of problems) console.log("  -", p);
  process.exit(1);
}
console.log("\n✓ live HA check passed");
