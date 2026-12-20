#!/usr/bin/env node
// Trace monochrome icon paths from icon source images and split them into
// hashed chunks for the native `icons` icon set
// (window.customIcons["icons"], same mechanism as custom-brand-icons).
//
// Usage:
//   node scripts/build-icons.mjs --images /path/to/images [--out dist/icons]
//                                [--size 96] [--chunks 64] [--preview <dir>]
//
// - input: a flat directory of sample images named <model>.<png|jpg|gif|webp>
// - for every image the alpha channel becomes a silhouette (alpha > 128),
//   which is traced with potrace into one SVG path on a 96x96 viewBox
// - icons are packed into <chunks> ES modules: icon-<n>.js exporting
//   { "<model>": "<path d>" } with n = fnv1a32(model) % chunks
//   (must match ICON_CHUNK_COUNT and iconChunkIndex() in src/)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import potrace from "potrace";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMG_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp"]);
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

function parseArgs(argv) {
  const args = { out: path.join(ROOT, "dist/icons"), size: 96, chunks: null, preview: null };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const name = key.slice(2);
    const value = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    if (name === "images") args.images = value;
    else if (name === "out") args.out = path.resolve(value);
    else if (name === "size") args.size = Number(value);
    else if (name === "chunks") args.chunks = Number(value);
    else if (name === "preview") args.preview = path.resolve(value);
    else throw new Error(`Unknown option: ${key}`);
  }
  if (!args.images || args.images === true) throw new Error("--images <dir> is required");
  return args;
}

function readChunkCount() {
  const src = fs.readFileSync(path.join(ROOT, "src/const.ts"), "utf8");
  const m = src.match(/ICON_CHUNK_COUNT\s*=\s*(\d+)/);
  if (!m) throw new Error("ICON_CHUNK_COUNT not found in src/const.ts");
  return Number(m[1]);
}

function fnv1a32(text) {
  let hash = FNV_OFFSET;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash >>> 0;
}

const TRACE_OPTIONS = { threshold: 128, turdSize: 4, optCurve: true, optTolerance: 0.5, alphaMax: 1.0 };

async function traceImage(file, size) {
  const { data, info } = await sharp(file)
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const gray = Buffer.alloc(info.width * info.height);
  let opaque = 0;
  for (let i = 0; i < gray.length; i++) {
    const on = data[i * 4 + 3] > 128;
    if (on) opaque++;
    gray[i] = on ? 0 : 255;
  }
  if (opaque === 0) return "";
  if (opaque >= info.width * info.height) return ""; // no transparent background -> unusable silhouette
  const bw = await sharp(gray, { raw: { width: info.width, height: info.height, channels: 1 } }).png().toBuffer();
  const svg = await new Promise((resolve, reject) => {
    potrace.trace(bw, TRACE_OPTIONS, (err, out) => (err ? reject(err) : resolve(out)));
  });
  const match = svg.match(/<path[^>]*\sd="([^"]+)"/);
  return match ? match[1] : "";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const chunkCount = args.chunks ?? readChunkCount();
  const files = fs
    .readdirSync(args.images)
    .filter((f) => !f.startsWith("_") && IMG_EXT.has(path.extname(f).toLowerCase()))
    .sort();
  if (!files.length) throw new Error(`no images found in ${args.images}`);
  console.log(`tracing ${files.length} images -> ${chunkCount} chunks (size ${args.size}px) ...`);

  const chunks = Array.from({ length: chunkCount }, () => []);
  const skipped = [];
  const total = files.length;
  let done = 0;
  let totalPathBytes = 0;
  let maxPath = { model: "", len: 0 };
  const previews = [];
  const startedAt = Date.now();

  const CONCURRENCY = 12;
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= total) return;
      const file = files[i];
      const model = path.basename(file, path.extname(file));
      try {
        const d = await traceImage(path.join(args.images, file), args.size);
        if (!d || d.length < 12) {
          skipped.push(`${model}: empty trace`);
          continue;
        }
        const idx = fnv1a32(model) % chunkCount;
        chunks[idx].push([model, d]);
        totalPathBytes += d.length;
        if (d.length > maxPath.len) maxPath = { model, len: d.length };
        if (args.preview && previews.length < 24) previews.push([model, d]);
      } catch (err) {
        skipped.push(`${model}: ${err.message}`);
      }
      done++;
      if (done % 1000 === 0) {
        const rate = done / ((Date.now() - startedAt) / 1000);
        console.log(`  ${done}/${total} (${rate.toFixed(1)}/s) skipped=${skipped.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  fs.rmSync(args.out, { recursive: true, force: true });
  fs.mkdirSync(args.out, { recursive: true });
  let maxChunk = 0;
  let maxChunkIndex = -1;
  const sizes = [];
  for (let i = 0; i < chunkCount; i++) {
    const entries = chunks[i]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([model, d]) => `${JSON.stringify(model)}:${JSON.stringify(d)}`)
      .join(",");
    const body = `export default {${entries}};\n`;
    fs.writeFileSync(path.join(args.out, `icon-${i}.js`), body, "utf8");
    const bytes = Buffer.byteLength(body, "utf8");
    sizes.push(bytes);
    if (bytes > maxChunk) {
      maxChunk = bytes;
      maxChunkIndex = i;
    }
  }

  if (args.preview) {
    fs.mkdirSync(args.preview, { recursive: true });
    for (const [model, d] of previews) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${args.size} ${args.size}" width="${args.size * 2}" height="${args.size * 2}"><rect width="${args.size}" height="${args.size}" fill="#f2f2f2"/><path d="${d}" fill="#222"/></svg>`;
      fs.writeFileSync(path.join(args.preview, `${model}.svg`), svg, "utf8");
    }
    console.log(`preview: ${previews.length} svg files -> ${args.preview}`);
  }

  const traced = total - skipped.length;
  const avg = traced ? Math.round(totalPathBytes / traced) : 0;
  console.log(`✓ icons traced: ${traced}/${total} | skipped: ${skipped.length}`);
  console.log(`  path bytes: ${(totalPathBytes / 1024).toFixed(0)} KB total, avg ${avg} B/icon, max ${maxPath.len} B (${maxPath.model})`);
  console.log(`  chunks: ${chunkCount} -> ${args.out} | largest icon-${maxChunkIndex}.js = ${(maxChunk / 1024).toFixed(0)} KB`);
  if (skipped.length) {
    fs.writeFileSync(path.join(args.out, "_skipped.txt"), skipped.join("\n") + "\n", "utf8");
    console.log(`  skipped list: ${path.join(args.out, "_skipped.txt")}`);
  }

  // Write the untraced model list into the bundle source so getIconList() does
  // not advertise icons whose silhouette could not be traced.
  const untraced = skipped.map((line) => line.split(":")[0]);
  const meta = `// Generated by scripts/build-icons.mjs — do not edit by hand.\nexport const UNTRACED_MODELS: ReadonlySet<string> = new Set(${JSON.stringify(untraced)});\n`;
  fs.writeFileSync(path.join(ROOT, "src/icon-meta.ts"), meta, "utf8");
  console.log(`  untraced models written to src/icon-meta.ts (${untraced.length})`);
}

main().catch((err) => {
  console.error(`✗ ${err.stack || err.message}`);
  process.exit(1);
});
