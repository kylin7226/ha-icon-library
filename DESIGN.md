# Icon Library for Home Assistant — 设计文档（ha-icon-library）

> 状态：已实现（v0.1.0：原生图标集 `pk:` + 侧边栏「图标库」面板 + 附带卡片；已通用化命名，不再绑定 mijia）
> 图标数据源（当前内置源）：https://github.com/kylin7226/mijia-product-icons（上游 `iop666/mijia-product-icons` 的 fork）；插件身份与图标源解耦，后续可接入其他图标库/手动图标。

## 1. 目标与约束

- **与 custom-brand-icons 相同的图标集能力**：注册 `window.customIcons["pk"] = { getIcon, getIconList }`（兼容 `window.customIconsets`），`<ha-icon icon="pk:<键>">` 在任何 `icon:` 字段可用，HA 原生图标选择器可列出并搜索全部图标；图标为从样图描摹的单色剪影（currentColor 着色），按 FNV-1a 分 64 个 chunk 懒加载。
- 在 Home Assistant 里提供**可检索的米家图标库**：侧边栏面板「图标库」支持按名称/型号/大类/品牌搜索全部 11,161 个图标，点开可复制 YAML/型号/图标值/图片地址；附带同源 Lovelace 卡片 `custom:icon-library-icon` 用于仪表盘展示彩色产品样图。
- **按需下载**：安装插件时不下载任何图片；只有卡片真正渲染且进入视口时才取图。
- **按需缓存**：内存 → IndexedDB（LRU 上限）→（可选）HA 服务端磁盘缓存；未用过的图永远不落地。
- **全量名称清单缓存**：全部 11k 个图标的名称/型号/大类/品牌清单（`manifest.json`）首次使用时整体拉取一次并持久化到 IndexedDB，之后离线可用、后台校验更新（详见 §5.1）。
- **SVG 优先、PNG 兜底**：图标仓库存在 `svg/<型号>.svg` 时用 SVG；没有就用 `全部示例样图/<型号>.png`（**文件名除 `.svg` / `.png` 扩展名外完全一致**）。不使用 MDI 图标兜底，PNG 就是最终兜底。
- 渲染用 `<img>`（SVG 以图片方式加载，脚本不执行），因此 SVG 可以是彩色多 path，**不受 HA `ha-icon` 单 path 单色限制**。
- 插件仓库本身不包含任何图片，安装体积 ≈ 一个 20 KB 左右的 JS 包。

非目标（本阶段不做）：

- 不注册 `window.customIcons`（PNG/SVG 图片进不了 HA 原生图标选择器，`icon:` 字段仍用 MDI）。
- 不修改 `ha-icon` 或 HA 前端源码。
- 不做 MDI 图标兜底。

## 2. 图标仓库约定（kylin7226/mijia-product-icons）

当前仓库实际内容（2026-12-20 核对）：

```
├─ 全部示例样图/         11,158 张，扁平，文件名=型号（png 11153 / jpg 2 / gif 2 / webp 1）
├─ 分类示例样图/         同样 11,158 张，按 17 大类分目录（重复副本，插件不使用）
├─ 清单/00_总清单.csv    11,161 行：大类,品牌,产品名称,型号,图片文件名,备注
├─ 更新清单/             9 期快照更新明细
└─ README.md / THIRD-PARTY-NOTICES.md
```

当前**没有任何 SVG**。后续约定（插件按此约定查找，不需要改代码）：

```
svg/<型号>.svg            # 新增目录：如 svg/xiaomi.airp.mp5b.svg，与 PNG 同名
svg-index.json            # 可选：由脚本生成，列出有 SVG 的型号，避免 404 探测
全部示例样图/<型号>.png   # PNG 兜底，与 SVG 同名不同扩展名
```

命名规则：`<型号>.svg` ↔ `<型号>.png` 除扩展名外完全一致，插件不做任何文件名映射。
（备注：仓库现存 5 个非 `.png` 文件 `phnix.waterheater.sf.jpg`、`klf888.switch.sw3a01.webp`、`e11035.airer.9000x.gif`、`moyu.washer.s1hm.jpg`、`zunge.light.wy0a01.gif`；按统一约定它们不再特殊处理，如需要可在图标仓库补齐同名 `.png`。）

## 3. 仓库结构（插件仓库 `ha-icon-library`，独立于图标仓库）

HACS 要求 bundle 文件名与仓库名一致，故仓库/产物命名为 `ha-icon-library`；元素名称为 `<icon-library-panel>`（面板）、`<icon-library-icon>` / `custom:icon-library-icon`（卡片）。

```
ha-icon-library/
├─ hacs.json                     # {"name":"Mijia Product Icons","filename":"ha-icon-library.js",...}
├─ package.json / rollup.config.js / tsconfig.json   # Rollup + TypeScript + Lit → 单个 ES bundle
├─ src/
│  ├─ main.ts                    # 入口：导出卡片/编辑器、注册 window.customCards
│  ├─ card.ts                    # <icon-library-icon> 卡片 + <icon-library-icon-editor> 编辑器
│  ├─ panel.ts                   # <icon-library-panel> 侧边栏检索面板（搜索/分类/分页/详情复制）
│  ├─ iconset.ts                 # 原生图标集注册：customIcons["pk"] getIcon/getIconList、分块加载、启动时序修复
│  ├─ icon-meta.ts               # 由 build-icons 生成：未能描摹（整幅不透明照片）的型号列表
│  ├─ loader.ts                  # 编排：可见才加载 → 内存 → IDB → 镜像；并发去重、负缓存
│  ├─ manifest.ts                # 全量名称清单 + svg-index 的拉取、缓存、SWR 通知
│  ├─ cache.ts                   # IndexedDB：icons LRU 存储 + kv 元数据/负缓存
│  ├─ resolver.ts                # 型号校验、镜像归一化、候选 URL（svg → png）
│  ├─ const.ts / types.ts
├─ dist/
│  ├─ ha-icon-library.js     # 唯一需要注册的资源（图标集 + 面板 + 卡片 + 编辑器，约 82 KB）
│  ├─ icons/icon-0..63.js          # 原生图标集分块（约 4.9 MB / 64 块，按需动态 import）
│  └─ manifest.json                 # 名称清单；随插件发布，同时建议提交到图标仓库根目录
├─ scripts/build-manifest.mjs       # 读 00_总清单.csv → manifest.json；可选 --svg-dir 生成 svg-index.json
├─ scripts/build-icons.mjs          # 样图 alpha 剪影 → potrace → 96×96 path → 哈希分块 + icon-meta.ts
├─ test/e2e.mjs / test/ha-live.mjs  # 行为测试（fixture + Chrome）与真实 HA 端到端测试
└─ README.md
```

名称清单的查找顺序：`<mirror>/manifest.json`（图标仓库根目录）→ `new URL('./manifest.json', import.meta.url)`（与 JS 同目录）。

## 4. 解析规则（requirement 2）

输入：`model`（来自 `model:` 配置，或 `entity.attributes[model_attr]`，默认 `model_attr: model`）。
输出：候选 URL 有序列表，逐个尝试直到成功。

```
候选顺序（svg_mode: auto，默认）：
0. 本地覆盖（可选）：/local/icon-library/<model>.svg → /local/icon-library/<model>.png
1. 若 svg-index 命中（或 svg-index 不存在且 svg_mode=prefer/网络失败乐观尝试）：
   <base>/svg/<model>.svg
2. PNG 兜底：
   <base>/全部示例样图/<model>.png
3. 两者都失败 → 空白占位（不显示破图、不切换 MDI 图标）
```

`svg_mode` 语义：

| 值 | 行为 |
|---|---|
| `auto`（默认） | 先取 `svg-index.json`（IDB 缓存 12h）：命中→试 SVG；索引 404→直接 PNG；索引请求失败→乐观试 SVG，404 后转 PNG 并负缓存 |
| `prefer` | 不查索引，永远先试 SVG，404 再 PNG（每次新图多 1 次 404 请求） |
| `off` | 只用 PNG |

要点：

- **没有 SVG 时不产生多余请求**：`svg-index.json` 404 或索引里没有该型号 → 直接走 PNG。
- 404 结果进**负缓存**（内存 + IDB，TTL 6h），避免重复探测。
- 索引是可选优化：没有 `svg-index.json` 也能工作（乐观模式），只是会多一次 404。
- `<base>` 支持多镜像，按序回落（见 §6）。

## 5. 缓存设计（requirement 1）

| 层 | 位置 | 键 | 说明 |
|---|---|---|---|
| L1 内存 | 页面 `Map` | `model + ':' + variant` | 存 ObjectURL；组件卸载时 `revokeObjectURL` |
| L2 IndexedDB | 浏览器 `icon-library-cache` | 同上 | 存 `{blob, ext, source, ts, lastUsed}`；LRU 上限默认 300 张 / 30 MB，写入时淘汰最旧至 80% 水位 |
| L3 HTTP 缓存 | 浏览器/CDN | URL | CDN 自带，零代码 |
| L4（可选，二期） | HA 主机 `config/.storage/mijia_icon_cache/` | `<model>.svg/.png/.webp` | 自定义集成 `icon_library_proxy`（可选）提供 `/api/mijia_icon/<model>`，首次请求才下载并落盘，多终端共享 |

- **触发时机**：`IntersectionObserver` 进入视口才发起加载；`loading="lazy"` 双保险；默认不预加载。
- **并发去重**：同一型号同时被多张卡片请求时合并为一次 in-flight Promise。
- **负缓存**：键 `miss:<model>:<variant>`，TTL 6h。
- **失效**：`cache_version`（默认取插件版本）；升级插件/图标仓库大改时 bump 即可整体失效；`svg-index.json` TTL 12h。
- **清理**：卡片提供 `clear_cache` 动作（或调用 `localStorage` 标记 + 下次启动清 IDB）。

### 5.1 全量图标名称清单缓存（manifest.json）

需求：所有图标的名称（型号 → 产品名/大类/品牌）要缓存，避免每次渲染/搜索都请求网络，并支持离线显示与搜索。

- **数据来源**：由 `scripts/build-manifest.mjs` 从图标仓库 `清单/00_总清单.csv`（11,161 行）生成紧凑 `manifest.json`，随插件 release 发布（也可放图标仓库）。
- **格式**（压缩体积，索引化分类与品牌）：

```json
{
  "version": "2026-12-14+<sha8>",
  "generated_at": "2026-12-20T04:00:00Z",
  "categories": ["插座开关", "照明", "..."],
  "brands": ["小米出品", "云米", "..."],
  "icons": {
    "xiaomi.airp.mp5b": ["米家空气净化器 5", 3, 0],
    "some.removed.model": ["…", 2, 1, 1]
  }
}
```

  数组含义：`[名称, 大类下标, 品牌下标, 标记?]`；`标记=1` 表示官网已移除（37 条）、`标记=2` 表示无图（1 条，卡片跳过请求直接空白占位）。不含文件名覆盖字段（SVG/PNG 同名规则）。预计原始 ~0.8 MB，gzip 后 ~180–250 KB。
- **存储**：IndexedDB 数据库 `icon-library-cache` 的 `kv` store，store `kv`，键 `manifest`，值 `{version, generatedAt, raw, parsed, fetchedAt}`；内存里保留单例 `Promise` 解析结果，全页共享。
- **加载策略（stale-while-revalidate）**：
  1. 启动/首次需要名称时：IDB 有缓存 → 立即用缓存（同步可用、离线可用）；
  2. 若 `fetchedAt` 超过 24h，或每次页面加载时后台静默 `fetch(manifest.json)`（带 `If-None-Match`/比较 `version`），有新版本才替换 IDB 并通知已渲染卡片刷新名称；
  3. IDB 为空 → 显示型号占位，`fetch` 完成后写入 IDB 并回填名称；
  4. 网络失败 → 继续用旧缓存（记录 `stale: true`），无缓存则退回只显示型号，不阻塞图标加载。
- **使用方**：卡片 `show_name`/`alt`、`model` 校验（未知型号仍尝试按 URL 取图）、内置图标库面板检索（名称/型号/大类/品牌）。
- **与图标缓存分离**：manifest 是「全量名称」一次性缓存；图片仍是「用到哪张才下哪张」的 LRU 缓存，互不影响。
- **更新**：图标仓库换新快照后重跑 `build-manifest.mjs` 并发布新插件版本；`version` 变化触发客户端后台刷新，无需用户手动清缓存。

## 6. 镜像与 URL

```
1. https://cdn.jsdelivr.net/gh/kylin7226/mijia-product-icons@<ref>/
2. https://raw.githubusercontent.com/kylin7226/mijia-product-icons/<ref>/
3. 用户自定义 base_url（OSS/COS/自建反代/HA 服务端代理）
```

- `<ref>` 默认 `main`，建议正式使用固定 commit/tag（jsDelivr 会缓存 `@main`）。
- 中文目录用 `encodeURIComponent("全部示例样图")`。
- 卡片配置 `mirrors:` 可覆盖顺序；`base_url:` 可只留一个源。

## 7. 面板与卡片接口

### 7.1 侧边栏检索面板（`<icon-library-panel>`，通过 `panel_custom` 挂载）

```yaml
panel_custom:
  - name: icon-library-panel            # HA 2026.12：name 即自定义元素名（无 webcomponent_name）
    sidebar_title: 米家图标库
    sidebar_icon: mdi:image-search
    url_path: icon-library
    module_url: /local/community/ha-icon-library/ha-icon-library.js?v=0.1.1
    embed_iframe: false
    require_admin: false
    config:                            # 可选：覆盖镜像（panel.config.mirrors / base_url）
      mirrors:
        - https://cdn.jsdelivr.net/gh/kylin7226/mijia-product-icons@main/
        - https://raw.githubusercontent.com/kylin7226/mijia-product-icons/main/
```

- 数据来源：全量 `manifest.json`（走 §5.1 缓存）；瓦片复用 `<icon-library-icon>`（共享 §4/§5 的解析、懒加载与 IndexedDB 缓存）。
- 交互：搜索框（空格分词 AND，匹配名称/型号/大类/品牌，150ms 防抖）、17 个大类 chips、每页 48 个 + 「加载更多」、统计行（找到 N 个 / 已显示 M 个）、空结果一键清空。
- 详情浮层：144px 预览图、名称、型号/大类/品牌/状态（已下架/无图）、按钮「复制 YAML / 复制型号 / 复制图片地址」+ YAML 代码块；剪贴板不可用时降级 `execCommand('copy')`。

### 7.2 原生图标集（`window.customIcons["pk"]`，与 custom-brand-icons 同款能力）

- 注册（模块加载即执行，main.ts 调用 `registerMijiaIconSet()`）：
  - `window.customIcons["pk"] = { getIcon, getIconList }`；`window.customIconsets["pk"] = getIcon`（旧版兼容）。
  - `getIcon(name)` → 校验型号 → `idx = fnv1a32(model) % 64` → 动态 `import(new URL('./icons/mijia-' + idx + '.js', import.meta.url))` → 返回 `{ path, viewBox: "0 0 96 96" }`；分块模块缓存；未知/非法型号返回空 path。
  - `getIconList()` → 取 manifest（优先 `ensureManifest([])` 即与 JS 同目录的 `manifest.json`，失败再回退镜像）→ 输出 `{ name: model, keywords: [产品名, 大类, 品牌] }`，排除无图标记（flag=2）与 `UNTRACED_MODELS`。
- **启动时序修复**：HA 在资源脚本加载前就渲染了侧边栏/仪表盘，早期 `<ha-icon icon="pk:...">` 会落到 legacy `<iron-icon>` 并保持空白。注册后立即扫描所有 shadow root 中 `_legacy === true` 的 `ha-icon`，清标志并重调 `_loadIcon()`，并在 250ms / 1500ms 再扫一次（与 custom-brand-icons 相同做法）。
- **图标生成**（`scripts/build-icons.mjs`）：样图 resize 96 contain → alpha>128 作前景 → 灰度图 → potrace（threshold 128, turdSize 4, optCurve, optTolerance 0.5）→ 单条 `<path d>`；整幅不透明/全透明的图跳过（150 张）并写入 `src/icon-meta.ts`；成功 11,008 张，平均 459 B，总计 4.9 MB，最大分块 111 KB。
- **分发**：分块是多文件，HACS 需以 ZIP（`ha-icon-library.zip`，HA 2026.12+）发布，或手动复制整个 `dist/`；`hacs.json` 最低版本设为 `2026.12.0`。

### 7.3 卡片接口（Lovelace）

```yaml
type: custom:icon-library-icon
entity: light.desk             # 可选：从实体属性取型号
model: yeelink.light.ml26      # 可选：直接指定型号（优先级高于 entity）
model_attr: model              # 可选：实体上取型号的属性名，默认 model
size: 56                       # 图标边长 px，默认 48
show_name: false               # 可选：显示产品名（读已缓存的 manifest）
svg_mode: auto                 # auto | prefer | off
mirrors: []                    # 可选：自定义镜像前缀列表
cache:
  max_items: 300
  max_bytes: 31457280
```

渲染：`<img src=objectURL>` + `object-fit: contain`，`alt` 用产品名或型号；SVG 与 PNG 都取不到时渲染空白占位（不显示破图、不使用 MDI）；支持 `tap_action` 可选（点击触发 `more-info` 等，二期）。

检索面板（已实现）：侧边栏「图标库」`<icon-library-panel>`，直接复用已缓存的全量 manifest（11k 条），支持按名称/型号/大类/品牌搜索，点击生成 YAML/图标值。

## 8. 错误处理与安全

- 镜像全部失败或 SVG、PNG 都不存在 → 空白占位；不显示破图、不使用 MDI 兜底。
- 型号为空/非法字符 → 空白占位；型号做 `encodeURIComponent` 且校验不含 `/`。
- SVG 只通过 `<img>` 加载（blob URL），不内联进 DOM → 脚本/外链不执行。
- 不请求 `分类示例样图/`（重复副本，浪费流量）。
- 版权：图标归小米等权利人，插件默认指向用户自己的 fork；README 注明仅个人使用。

## 9. 实施分期

1. **P1（MVP）**：卡片 + resolver（本地覆盖→SVG→PNG→空白占位）+ L1/L2 缓存 + 负缓存 + 镜像回落；`manifest.json` 生成脚本与全量名称清单缓存（§5.1）；打包脚本与 `hacs.json`。
2. **P2（已完成）**：侧边栏检索面板 `<icon-library-panel>`、`svg-index.json` 生成脚本、原生图标集 `pk:` 与分块生成脚本。
3. **P3（可选）**：HA 服务端缓存集成 `mijia_icon_proxy`（首次使用才落盘、可转 webp）、`tap_action`。

## 10. 验收标准

- 全新安装后 `config/www/community/ha-icon-library/` 内无任何图片文件。
- 打开含 1 张卡片的视图 → 网络面板只出现该型号的 1 次请求（有 SVG 时请求 SVG；无 SVG 时只请求 PNG，且不请求 `svg/`）。
- 刷新页面 → 不再发网络请求（IDB 命中）；清除站点数据后恢复首次行为。
- **名称清单**：首次打开后 `manifest.json` 写入 IndexedDB；之后断网刷新仍能显示全部产品名称并支持搜索；清单 `version` 更新后后台自动替换且无需手动清缓存。
- 把某型号 SVG 放进图标仓库 `svg/` 并更新 `svg-index.json` → 同型号卡片自动改用 SVG，无需改配置。
- SVG 与 PNG 都不存在 / 断网且无缓存 → 空白占位（无破图、无 MDI 图标），控制台无未捕获异常。

## 11. 实现备注（v0.1.0）

- **命名**：HACS 要求 bundle 文件名与仓库名一致，仓库与产物定为 `ha-icon-library`（v0.1.0 曾用 `mijia-product-icons-card`，因需求改为「图标插件 + 检索面板」而更名）；面板元素 `<icon-library-panel>`，卡片元素/类型仍为 `icon-library-icon` / `custom:icon-library-icon`。
- **manifest.json**：由 `scripts/build-manifest.mjs` 从 `清单/00_总清单.csv` 生成（本次 `--snapshot 2026-12-14`）：11,161 条图标、17 大类、1,479 品牌、已移除标记 37 条、无图标记 1 条（`ows.heater.pdeh1a`），694 KB 原始 / 165 KB gzip，`version = 2026-12-14+4d7f35e9`。查找顺序为 `<mirror>/manifest.json` → 与 JS 同目录的 `manifest.json`。
- **svg-index.json**：`auto` 模式下先读（IDB 缓存 12h）；404/无此文件 → 直接 PNG 不探测 SVG；全部镜像网络失败 → 乐观试 SVG。`prefer`/`off` 行为同 §4。
- **负缓存**：内存 + IDB，键 `neg:<model>:<variant>`，TTL 6h；SVG 404 后同型号再次加载不再探测 SVG。
- **manifest 刷新**：首次拉取后写 IDB；之后每次页面加载后台校验一次 `version`（最多 1 次），变化才替换并通知卡片；离线时继续用旧缓存。
- **额外配置**：`local_first`（默认 `false`）可选先试 `/local/icon-library/<model>.svg|png`。
- **测试结果**：
  - `npm test`（fixture 服务器 + 无头 Chrome 159）：16/16 通过，覆盖 §10 全部验收点（SVG 命中、PNG 兜底、svg-index 缺失、SVG 404 回落、双缺失占位与负缓存、视口懒加载、刷新零请求、LRU 淘汰、manifest 首次/离线/版本刷新、实体 model 属性、镜像回落、prefer/off、并发去重、无图标记）以及面板的搜索（名称/型号）、大类筛选、分页（48→96）、懒加载（仅视口内瓦片请求）、详情浮层与复制 YAML。
  - 真实 HA 2026.12.2 卡片仪表盘（`/icon-library-test`）：资源 `/local/community/ha-icon-library/ha-icon-library.js?v=0.1.1` 注册成功；6 张卡片中 5 张产品图经 jsDelivr 拉取并显示中文名称，未知型号 `no.such.model` 显示空白占位与型号文字；刷新后图标请求 0 次（IDB 命中）。
  - 真实 HA 2026.12.2 侧边栏面板（`/icon-library`，`configuration.yaml` 的 `panel_custom` 加载）：侧边栏出现「图标库」；首屏 48 个瓦片、仅视口内瓦片请求图标；搜索「空气净化器」→ 72 个结果（名称正确，如魔洁兔车载空气净化器P8S、米家空气净化器 5）；点开详情可复制 YAML（`type: custom:icon-library-icon` / `model: ...`）；大类「照明」→ 2370 个；无控制台/页面报错。截图见 `docs/panel-screenshot.png`、`docs/panel-detail.png`。
  - 真实 HA 下用本地 fixture 镜像验证「有 SVG 只请求 SVG、无 SVG 只请求 PNG」。
- **性能与镜像健康**：网络请求全局并发上限 10（避免 48 个瓦片同时压镜像）；某镜像连续失败 2 次后降级 2 分钟，后续图标直接走下一个镜像（实测 jsDelivr 偶发 403 时自动切到 raw，不再逐张浪费一次失败请求）。
- **原生图标集（v0.1.0 追加）**：
  - 图标生成：11,158 张样图下载到本地后描摹，成功 11,008、跳过 150（全幅不透明照片），平均 459 B/图标、总计 4.9 MB、64 块（最大 111 KB）；`src/icon-meta.ts` 记录未描摹型号。
  - `npm test`：17/17 通过（新增 T16：customIcons/customIconsets 注册、getIconList 排除 flag=2 与未描摹、keywords 为 产品名/大类/品牌、分块按 FNV-1a 桶按需加载且缓存）。
  - 真实 HA 2026.12.2：仪表盘 3 张原生 button 卡片分别用 `icon: pk:xiaomi.airp.mp5b / zhimi.heater.za1 / yeelink.light.ceil65`，`<ha-icon>` 渲染出 `ha-svg-icon` + `<path d>`（166/375/198 字符，viewBox 0 0 96 96，fill 为 `currentColor` 解析为 HA 主题色），仅加载对应的 3 个分块；`getIconList()` 返回 11,010 条；原生 `ha-icon-picker` 搜索「空气净化器」得到 72 个 `pk:` 图标（`pk:720.airp.001`、`pk:xiaomi.airp.mp5b` 等），按型号 `pk:xiaomi.airp.mp5b` 可精确定位。截图：`docs/native-icons.png`、`docs/native-picker.png`。
  - 已知限制：剪影图标无内部细节（开关/传感器等方形设备多为方形剪影）；150 张整幅照片无透明背景未生成；图标颜色只能单色随主题，如需彩色请用面板/卡片。

## 12. 通用化命名（v0.1.0 修订）

需求：图标库不局限于米家，后续还会有其他图标库或手动加入的图标，因此插件名/应用名不能绑定 `mijia`。已统一改为通用身份（全部集中在 `src/const.ts`）：

| 项 | 新值 | 旧值 |
|---|---|---|
| 仓库 / bundle / 本地目录 | `ha-icon-library`（`dist/ha-icon-library.js`） | `mijia-product-icons-ha` |
| 应用显示名（customCards / hacs.json） | `Icon Library` / `Icon Library Icon` | `Mijia Product Icons` |
| 侧边栏标题 / 路径 / 元素 | `图标库` / `/icon-library` / `<icon-library-panel>` | `米家图标库` / `/mijia-icons` / `<mijia-icons-panel>` |
| 卡片元素 / 类型 | `<icon-library-icon>` / `custom:icon-library-icon` | `custom:mijia-product-icon` |
| 原生图标前缀 | `pk:`（`window.customIcons["pk"]`） | `mijia:` |
| 图标分块 | `dist/icons/icon-<n>.js` | `dist/icons/mijia-<n>.js` |
| IndexedDB / 本地覆盖目录 | `icon-library-cache` / `/local/icon-library/` | `mijia-icons-cache` / `/local/mijia-icons/` |

- 图标源仓库仍是 `kylin7226/mijia-product-icons`（`DEFAULT_MIRRORS`、`清单/00_总清单.csv` 未变）；`manifest.json` 结构不变，只是消费方改名。
- 本地 HA 已同步：目录 `www/community/ha-icon-library/`、资源 `/local/community/ha-icon-library/ha-icon-library.js?v=0.1.1`、`configuration.yaml` 的 `panel_custom`（name `icon-library-panel`、sidebar_title `图标库`、url_path `icon-library`）、测试仪表盘 `icon-library-test`（9 张卡片，原生图标改用 `pk:` 前缀）。
- 回归：`npm test` 17/17；真实 HA 的卡片仪表盘、`/icon-library` 面板、原生 `pk:` 图标渲染（3 个分块 `/icons/icon-*.js`）、原生选择器搜索「空气净化器」（72 个 `pk:` 图标）、`getIconList()` 11,010 条全部通过。
- 扩展性：`src/const.ts` 集中管理插件身份；后续其他图标源按相同目录结构产出 `manifest.json` + 图标分块即可共用 `pk:` 前缀；需要分前缀时在 `src/iconset.ts` 的 `registerIconSet()` 中为每个前缀各注册一份 `getIcon/getIconList`。

## 13. 图标前缀改为 `pk:`（v0.1.1）

- 按用户要求，原生图标集前缀由 `icons:` 改为 **`pk:`**：`window.customIcons["pk"] = { getIcon, getIconList }`、`window.customIconsets["pk"] = getIcon`；`ICON_SET_PREFIX = "pk"`（`src/const.ts`），其余逻辑不变。
- 引用方式：`icon: pk:xiaomi.airp.mp5b`；面板详情「复制图标值」复制 `pk:<键>`；HA 原生图标选择器搜索/列出 `pk:` 图标（如「空气净化器」→ 72 个，`pk:720.airp.001`、`pk:xiaomi.airp.mp5b` 等）。
- 版本升至 `0.1.1`（package.json / CARD_VERSION），资源与 `panel_custom` 的 `module_url` 使用 `?v=0.1.1`；本地 HA 已替换 bundle、更新资源与仪表盘卡片（3 张原生按钮改为 `icon: pk:...`）并重启。
- 回归：`npm test` 17/17（T16 断言 `customIcons.pk` / `customIconsets.pk`）；真实 HA 卡片仪表盘、`/icon-library` 面板、原生 `pk:` 图标（分块 `/icons/icon-26|22|53.js`）、原生选择器中文检索全部通过；`docs/` 截图已重拍。
