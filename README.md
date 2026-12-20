# Icon Library — Home Assistant 图标库插件

通用的 Home Assistant 图标库插件：**插件名 `ha-icon-library`**，仓库地址 [github.com/kylin7226/ha-icon-library](https://github.com/kylin7226/ha-icon-library)，界面名「**图标库**」，图标前缀 **`pk:`**。能力与 [custom-brand-icons](https://github.com/elax46/custom-brand-icons) 相同：注册自定义图标集到 HA，任何支持 `icon:` 的地方都能用 `pk:<键>`，HA 原生图标选择器可搜索、可点选；另外附带侧边栏「图标库」检索页面和同源 Lovelace 卡片。

> 命名不绑定米家：当前内置的图标源是米家产品样图仓库（[kylin7226/mijia-product-icons](https://github.com/kylin7226/mijia-product-icons)），后续加入其他图标库或手动添加的图标时，继续共用本插件与 `pk:` 前缀，不需要改插件名。图标源通过 `mirrors` / `manifest.json` 配置，见下文「扩展其他图标库 / 手动图标」。

![native icons](docs/native-icons.png)

## 三种用法

### 1. 原生图标集 `pk:<键>`（与 custom-brand-icons 同款机制）

- 注册 `window.customIcons["pk"] = { getIcon, getIconList }`（兼容旧版 `window.customIconsets`），由 `<ha-icon>` 渲染为**单色图标**，颜色跟随 `currentColor`（随主题/文字颜色变化）。
- 任意 `icon:` 字段可用，例如：

```yaml
# 卡片
type: button
entity: light.desk
icon: pk:xiaomi.airp.mp5b
name: 空气净化器

# 或实体自定义
homeassistant:
  customize:
    light.desk:
      icon: pk:yeelink.light.ceil65
```

- **HA 原生图标选择器**（卡片/实体编辑里的图标选择）会列出全部 11,010 个 `pk:` 图标，可按名称、键（型号）、大类、品牌搜索（如输入「空气净化器」→ 72 个结果）：

![native picker](docs/native-picker.png)

- 实现细节：图标是从样图 alpha 通道描摹的单色剪影（potrace，96×96 viewBox）；按 FNV-1a 哈希分 64 个 chunk 放在 `dist/icons/icon-<n>.js`，`getIcon` 按需动态 import 对应分块（用不到不下载）；`getIconList` 的 keywords 为「产品名 / 大类 / 品牌」，清单取自 `manifest.json`（优先同目录副本）。
- 当前图标源覆盖：11,158 张样图中成功描摹 **11,008** 个；150 张整幅不透明照片无法抠剪影，已从图标列表排除（列表 11,010 = 11,161 − 1 无图 − 150 未描摹）。

### 2. 侧边栏「图标库」（彩色样图检索面板）

![panel screenshot](docs/panel-screenshot.png)

- 搜索框（名称 / 键 / 大类 / 品牌，空格分词）、大类 chips、每页 48 个 + 加载更多、详情浮层（大图、键/大类/品牌/状态、复制 YAML / 键 / **图标值 `pk:<键>`** / 图片地址）。
- 图片仍是**按需下载**（仅视口内瓦片请求）+ IndexedDB 缓存；SVG 优先、PNG 兜底。
- 需要 `configuration.yaml` 配置 `panel_custom`（见下方安装）。

### 3. 附带卡片 `custom:icon-library-icon`（彩色图展示）

```yaml
type: custom:icon-library-icon
entity: light.desk             # 可选：从实体属性取键（默认读 model 属性）
model: xiaomi.airp.mp5b        # 可选：直接指定键/型号（优先于 entity）
model_attr: model              # 可选：实体属性名，默认 model
size: 56                       # 图标边长 px，默认 48（8–512）
show_name: true                # 显示名称（读已缓存的 manifest），默认 false
svg_mode: auto                 # auto（默认）| prefer | off
mirrors: []                    # 自定义镜像前缀列表，按序回落
base_url: https://example.com/icons/   # 单个自定义源（优先于 mirrors）
local_first: false             # true 时先试 /local/icon-library/<键>.svg|png
cache:
  max_items: 300
  max_bytes: 31457280
```

`svg_mode`：`auto` 先查 `svg-index.json`（缓存 12h）命中才试 SVG、否则直接 PNG；`prefer` 总是先 SVG 再 PNG；`off` 只用 PNG。取不到时渲染空白占位，不使用 MDI 兜底。

## 安装

要求：Home Assistant **2026.12.0+**（已在 2026.12.2 实测）。

### 方式 A：手动安装（最直接，含图标分块）

```bash
mkdir -p /config/www/community/ha-icon-library
cp -R dist/* /config/www/community/ha-icon-library/
# 目录里应包含：ha-icon-library.js、manifest.json、icons/icon-0.js … icon-63.js
```

设置 → 仪表盘 → 资源 → 添加 JavaScript 模块：

```yaml
url: /local/community/ha-icon-library/ha-icon-library.js?v=0.1.1
type: module
```

### 方式 B：HACS / Marketplace

仓库：<https://github.com/kylin7226/ha-icon-library>（仓库名与 `dist/ha-icon-library.js` 同名；图标分块是多文件，Release 中附带 `ha-icon-library.zip`，HA 2026.12+ 支持 ZIP 安装）。

1. HACS → 右上角 ⋮ → 自定义存储库 → 添加 `https://github.com/kylin7226/ha-icon-library`，类别选 **Dashboard（plugin）**；
2. 安装后添加资源（同方式 A 的 URL）；
3. 发布新版本时（维护者）：`cd dist && zip -r ../ha-icon-library.zip ha-icon-library.js manifest.json icons`，把 `ha-icon-library.zip` 与 `ha-icon-library.js` 作为 Release 资产上传（当前 `v0.1.1` 已附带）。

### 启用侧边栏「图标库」（可选）

在 `configuration.yaml` 加入（HA 2026.12 的 `panel_custom` 中 `name` 即自定义元素名，旧版 `webcomponent_name` 已移除）：

```yaml
panel_custom:
  - name: icon-library-panel
    sidebar_title: 图标库
    sidebar_icon: mdi:image-search
    url_path: icon-library
    module_url: /local/community/ha-icon-library/ha-icon-library.js?v=0.1.1
    embed_iframe: false
    require_admin: false
    config:                          # 可选：覆盖图标源（不写则用默认 jsDelivr → raw）
      mirrors:
        - https://cdn.jsdelivr.net/gh/kylin7226/mijia-product-icons@main/
        - https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/
```

重启 Home Assistant 后侧边栏出现「图标库」，路径 `/icon-library`。

> **名称清单 `manifest.json`**：按 `<图标源>/manifest.json` → 与 JS 同目录的 `manifest.json` 顺序查找（原生图标集的 `getIconList` 优先用同目录副本，速度最快）。建议把 `dist/manifest.json` 也提交到图标仓库根目录。

## 图标仓库约定（当前源：kylin7226/mijia-product-icons）

```
svg/<键>.svg              # 可选：转换好的 SVG，如 svg/xiaomi.airp.mp5b.svg
svg-index.json            # 可选：列出有 SVG 的键（没有则 auto 模式直接走 PNG）
全部示例样图/<键>.png     # PNG 兜底（与 SVG 同名不同扩展名）
清单/00_总清单.csv        # 图标索引与名称的源数据：大类,品牌,产品名称,型号,图片文件名,备注
manifest.json             # 由本插件脚本从 00_总清单.csv 生成，放在图标仓库根目录
```

> **SVG 图标源文件放哪里？** 放在**图标仓库的 `svg/` 目录**（`kylin7226/mijia-product-icons/svg/`，与 `全部示例样图/` 并列，已在图标仓库建好，含说明 `svg/README.md` 与空的 `svg-index.json`），不要放进本插件仓库：插件仓库的 `dist/icons/icon-*.js` 是从样图描摹出的单色剪影分块（供原生 `pk:` 图标集使用），而彩色/多 path 的 SVG 源文件属于图标源数据，和 PNG 样图放在一起。文件名与 PNG 同名：`svg/<键>.svg` ↔ `全部示例样图/<键>.png`。

- 新增 SVG 后重建 `svg-index.json`（只更新索引，不动 manifest）：

```bash
node scripts/build-manifest.mjs --no-manifest \
  --svg-dir /path/to/mijia-product-icons/svg \
  --svg-out /path/to/mijia-product-icons/svg-index.json \
  --snapshot 2026-12-20
```

  提交 `svg/*.svg` 与 `svg-index.json` 后，卡片/面板的 `svg_mode: auto` 会对索引里的型号优先请求 SVG（404 自动回落 PNG），其余型号仍直接走 PNG。当前 `svg/` 为空、`models: []`，所以全部走 PNG。

- 生成/更新名称清单：

```bash
node scripts/build-manifest.mjs \
  --url "https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/$(python3 -c "import urllib.parse;print(urllib.parse.quote('清单/00_总清单.csv'))")" \
  --snapshot 2026-12-14 --out dist/manifest.json
```

- 重新生成原生图标集分块（`dist/icons/icon-*.js` 与 `src/icon-meta.ts`）：

```bash
# --images 指向一个扁平目录：<键>.<png|jpg|gif|webp>（即仓库的 全部示例样图/）
npm run build:icons -- --images /path/to/全部示例样图 --out dist/icons
# 可选：--chunks 64（需与 src/const.ts 的 ICON_CHUNK_COUNT 一致）、--preview <dir> 输出预览 SVG
```

- 当前仓库有 5 个非 `.png` 文件（`phnix.waterheater.sf.jpg`、`klf888.switch.sw3a01.webp`、`e11035.airer.9000x.gif`、`moyu.washer.s1hm.jpg`、`zunge.light.wy0a01.gif`）；按统一规则它们按 `<键>.png` 解析，需要展示时请补同名 `.png`。

## 扩展其他图标库 / 手动图标

- 插件身份（`APP_SLUG` / 显示名 / 卡片与面板元素名 / 图标前缀 / 分块文件名）全部集中在 `src/const.ts`，与具体图标源解耦。
- 接入新图标源：
  1. 用同样的目录结构准备一个图标仓库（或本地目录）：`<键>.png` / `svg/<键>.svg` + `清单/00_总清单.csv`；
  2. 运行 `build-manifest.mjs` 生成 `manifest.json`、`build-icons.mjs` 生成图标分块（分块按 `键` 的哈希合并，可把多个来源的图标一起放进 `dist/icons/`）；
  3. 面板/卡片里通过 `mirrors` / `base_url` 指向新源；本地覆盖目录 `/config/www/icon-library/`（`local_first: true`）可直接放手动图标。
- 原生图标前缀目前统一为 `pk:`；若希望不同图标库用不同前缀（如 `mijia:`、`brandx:`），在 `src/iconset.ts` 的 `registerIconSet()` 中为每个前缀注册一份 `getIcon/getIconList` 即可。

## 缓存与请求行为

| 项 | 说明 |
|---|---|
| 图标分块（原生图标集） | 64 个 chunk 按需动态 import，浏览器模块缓存；用到哪个分块才下载哪个 |
| 彩色样图（面板/卡片） | 内存 Map → IndexedDB `icon-library-cache`（LRU，默认 300 张 / 30 MB）→ 镜像；视口内才请求；不存在项负缓存 6h |
| 名称清单 | `manifest.json` 首拉一次写入 IndexedDB，离线可用；每次页面加载后台校验 `version` |
| 镜像 | jsDelivr → raw.githubusercontent → 自定义；连续失败 2 次的镜像降级 2 分钟；全局并发上限 10 |
| 清除缓存 | 浏览器开发者工具 → Application → IndexedDB → 删除 `icon-library-cache` |

## 开发

```bash
npm install
npm run build            # dist/ha-icon-library.js
npm run typecheck
npm run build:manifest -- --csv /path/to/00_总清单.csv --out dist/manifest.json
npm run build:icons -- --images /path/to/全部示例样图 --out dist/icons

# 行为测试（本机 Chrome；test/ 下 npm install 安装 playwright-core）
cd test && npm install && cd ..
npm test

# 真实 HA 端到端（需要已运行的 HA、资源、测试仪表盘与长期令牌）
HA_TOKEN=... node test/ha-live.mjs /icon-library-test
```

行为测试 17 个场景：卡片/编辑器校验、SVG 命中只请求 SVG、无 SVG 只请求 PNG、svg-index 缺失、SVG 404 回落、双缺失空白占位与负缓存、视口外不请求、刷新零请求、LRU 淘汰、名称清单首次/离线/版本刷新、实体属性取键、镜像回落、`svg_mode prefer/off`、并发去重、无图标记跳过、面板检索/分类/分页/懒加载/详情复制、原生图标集注册与分块懒加载。

真实 HA 2026.12.2 已验证：原生 `ha-icon` 渲染 `pk:` 图标并随主题着色；原生图标选择器搜索「空气净化器」返回 72 个 `pk:` 图标；`getIconList()` 返回 11,010 条；侧边栏「图标库」面板与卡片正常。

## 目录结构

```
ha-icon-library/
├─ hacs.json / package.json / rollup.config.js / tsconfig.json
├─ src/            main.ts iconset.ts icon-meta.ts card.ts panel.ts loader.ts manifest.ts cache.ts resolver.ts const.ts types.ts
├─ scripts/        build-manifest.mjs  build-icons.mjs
├─ dist/           ha-icon-library.js, manifest.json, icons/icon-0..63.js
├─ test/           e2e.mjs, ha-live.mjs
└─ .github/workflows/validate.yaml
```

## 许可与版权

插件代码 MIT。图标图片来自米家百科公开产品库，版权归小米等权利人，仅建议个人学习/自用；插件默认指向你自己的 fork，请勿公开再分发图片素材。
