#!/usr/bin/env node
// Build the compact icon-name manifest (dist/manifest.json) from the icon
// repository's 清单/00_总清单.csv, and optionally svg-index.json from a local
// svg/ directory.
//
// Usage:
//   node scripts/build-manifest.mjs [--csv <path> | --url <url>] [--out dist/manifest.json]
//                                   [--snapshot YYYY-MM-DD] [--svg-dir <dir>] [--svg-out dist/svg-index.json]
//                                   [--no-manifest]   # only (re)build svg-index.json, skip manifest
//
// Manifest format (kept small; category/brand are index references):
//   {
//     "version": "2026-12-14+1a2b3c4d",
//     "generated_at": "2026-12-20T04:00:00.000Z",
//     "categories": ["插座开关", "照明", "..."],
//     "brands": ["小米出品", "云米", "..."],
//     "icons": {
//       "xiaomi.airp.mp5b": ["米家空气净化器 5", 3, 0],
//       "some.removed.model": ["…", 2, 1, 1]
//     }
//   }
// icons[model] = [name, categoryIndex, brandIndex, flag?]
//   flag 1 = model removed from the official catalog (37 rows)
//   flag 2 = model has no sample image (1 row) -> the card renders a blank
//            placeholder without sending a request.

import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_CSV_URL =
  "https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/" +
  encodeURIComponent("清单") +
  "/" +
  encodeURIComponent("00_总清单.csv");

function parseArgs(argv) {
  const args = { out: path.join(ROOT, "dist/manifest.json"), svgOut: path.join(ROOT, "dist/svg-index.json") };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const name = key.slice(2);
    const value = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    if (name === "csv") args.csv = value;
    else if (name === "url") args.url = value;
    else if (name === "out") args.out = value;
    else if (name === "snapshot") args.snapshot = value;
    else if (name === "svg-dir") args.svgDir = value;
    else if (name === "svg-out") args.svgOut = value;
    else if (name === "no-manifest") args.noManifest = true;
    else throw new Error(`Unknown option: ${key}`);
  }
  return args;
}

// RFC 4180 style parser (handles BOM, quoted fields, embedded commas/newlines).
export function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.length > 1 || row[0] !== "") rows.push(row);
  }
  return rows;
}

export function buildManifest(csvText, { snapshot } = {}) {
  const table = parseCsv(csvText);
  if (!table.length) throw new Error("CSV is empty");
  const header = table[0].map((h) => h.trim());
  const col = (name) => {
    const idx = header.indexOf(name);
    if (idx < 0) throw new Error(`CSV header is missing column: ${name}`);
    return idx;
  };
  const iCat = col("大类");
  const iBrand = col("品牌");
  const iName = col("产品名称");
  const iModel = col("型号");
  const iFile = col("图片文件名");
  const iNote = col("备注");

  const categories = [];
  const catIdx = new Map();
  const brands = [];
  const brandIdx = new Map();
  const icons = {};
  let removed = 0;
  let noImage = 0;
  let duplicates = 0;

  for (let r = 1; r < table.length; r++) {
    const row = table[r];
    const model = (row[iModel] ?? "").trim();
    if (!model) continue;
    const cat = (row[iCat] ?? "").trim() || "其他";
    const brand = (row[iBrand] ?? "").trim() || "其他品牌";
    const name = (row[iName] ?? "").trim() || model;
    const file = (row[iFile] ?? "").trim();
    const note = (row[iNote] ?? "").trim();

    if (!catIdx.has(cat)) {
      catIdx.set(cat, categories.length);
      categories.push(cat);
    }
    if (!brandIdx.has(brand)) {
      brandIdx.set(brand, brands.length);
      brands.push(brand);
    }

    let flag;
    if (!file) {
      flag = 2;
      noImage++;
    } else if (note.includes("官网已移除")) {
      flag = 1;
      removed++;
    }

    if (Object.prototype.hasOwnProperty.call(icons, model)) duplicates++;
    const entry = [name, catIdx.get(cat), brandIdx.get(brand)];
    if (flag) entry.push(flag);
    icons[model] = entry;
  }

  const payload = { categories, brands, icons };
  const hash = createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 8);
  const generatedAt = new Date().toISOString();
  const snap = snapshot || generatedAt.slice(0, 10);

  return {
    manifest: {
      version: `${snap}+${hash}`,
      generated_at: generatedAt,
      categories,
      brands,
      icons,
    },
    stats: {
      icons: Object.keys(icons).length,
      categories: categories.length,
      brands: brands.length,
      removed,
      noImage,
      duplicates,
    },
  };
}

export async function buildSvgIndex(svgDir, { snapshot } = {}) {
  const names = (await readdir(svgDir, { withFileTypes: true }))
    .filter((d) => d.isFile() && d.name.toLowerCase().endsWith(".svg"))
    .map((d) => d.name.replace(/\.svg$/i, ""))
    .sort();
  const hash = createHash("sha256").update(names.join("\n")).digest("hex").slice(0, 8);
  const generatedAt = new Date().toISOString();
  return {
    version: `${snapshot || generatedAt.slice(0, 10)}+${hash}`,
    generated_at: generatedAt,
    models: names,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.noManifest) {
    if (!args.svgDir || args.svgDir === true) throw new Error("--no-manifest requires --svg-dir <dir>");
    const index = await buildSvgIndex(path.resolve(args.svgDir), { snapshot: args.snapshot });
    const svgOut = path.resolve(args.svgOut);
    await mkdir(path.dirname(svgOut), { recursive: true });
    await writeFile(svgOut, JSON.stringify(index), "utf8");
    console.log(`✓ svg-index written: ${svgOut} (${index.models.length} SVG models, version ${index.version})`);
    return;
  }
  let csvText;
  if (args.csv) {
    csvText = await readFile(path.resolve(args.csv), "utf8");
  } else {
    const url = args.url && args.url !== true ? args.url : DEFAULT_CSV_URL;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to download CSV: HTTP ${res.status} ${url}`);
    csvText = await res.text();
  }

  const { manifest, stats } = buildManifest(csvText, { snapshot: args.snapshot });
  const outPath = path.resolve(args.out);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(manifest), "utf8");
  const rawBytes = Buffer.byteLength(JSON.stringify(manifest), "utf8");
  const gzipBytes = (await import("node:zlib")).gzipSync(Buffer.from(JSON.stringify(manifest))).length;
  console.log(`✓ manifest written: ${outPath}`);
  console.log(`  version: ${manifest.version}`);
  console.log(
    `  icons: ${stats.icons} | categories: ${stats.categories} | brands: ${stats.brands} | removed: ${stats.removed} | no-image: ${stats.noImage} | duplicates: ${stats.duplicates}`
  );
  console.log(`  size: ${(rawBytes / 1024).toFixed(0)} KB raw, ${(gzipBytes / 1024).toFixed(0)} KB gzip`);

  if (args.svgDir && args.svgDir !== true) {
    const index = await buildSvgIndex(path.resolve(args.svgDir), { snapshot: args.snapshot });
    const svgOut = path.resolve(args.svgOut);
    await mkdir(path.dirname(svgOut), { recursive: true });
    await writeFile(svgOut, JSON.stringify(index), "utf8");
    console.log(`✓ svg-index written: ${svgOut} (${index.models.length} SVG models, version ${index.version})`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  });
}
