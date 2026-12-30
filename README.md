<div align="center">

<img src="public/favicon.svg" alt="VPN指南（VPN Compass）原创指南针标志" width="76" height="76" />

# VPN指南 · VPN Compass

**像旅行一样，找到适合你的 VPN 方案。**

面向尚未确定服务类型的全球中文用户打造的原创需求判断、消费选购、实际成本复算与技术知识平台（`https://vpnzhinan.com/`）。

[![Astro 5](https://img.shields.io/badge/Astro-5.18-14532D?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![Node >=20](https://img.shields.io/badge/Node-%3E%3D20%20(.node--version%2022)-10291D?style=flat-square&logo=node.js&logoColor=white)](.node-version)
[![Indexable](https://img.shields.io/badge/Indexable-true%20(Production)-14532D?style=flat-square)](public/robots.txt)
[![Pages 156](https://img.shields.io/badge/Static%20Pages-156%20(154%20Sitemap)-FACC15?style=flat-square&labelColor=10291D)](src/pages/sitemap.xml.ts)
[![Brands 79](https://img.shields.io/badge/Brand%20Profiles-79%20(34%20promo%20%2F%2045%20neutral)-14532D?style=flat-square)](src/pages/brands/index.astro)
[![Unit Tests](https://img.shields.io/badge/Unit%20Tests-31%2F31%20PASS-14532D?style=flat-square)](tests/unit.test.mjs)
[![E2E](https://img.shields.io/badge/Chrome%20E2E-52%2F52%20PASS-14532D?style=flat-square)](scripts/test-e2e.mjs)
[![Cloudflare Pages](https://img.shields.io/badge/Deploy-Cloudflare%20Pages%20Ready-F38020?style=flat-square&logo=cloudflare&logoColor=white)](public/_headers)

[正式域名](https://vpnzhinan.com/) · [部署说明](#部署上线cloudflare-pages-零配置) · [核心规模](#核心规模与实测指标) · [常用命令](#常用命令) · [商业独立性](#商业独立性与数据隔离)

</div>

---

## 核心定位与设计原则

本站围绕 **Plan A｜VPN需求与选购向导 V1.1** 构建，优先帮助还没有决定买什么服务的读者回答六个问题：

1. **我真的需要购买吗？** —— 保留「无需购买」「暂缓购买」「优先咨询单位网络」「现有信息不足」四种独立结论。
2. **VPN、机场、代理、加速器到底有何区别？** —— 分清管理责任、客户端门槛、协议原理与适用边界。
3. **不同使用场景该看哪些硬指标？** —— 覆盖公共网络、远程办公、视频会议、多台设备、手机、家庭网络、短期出行与轻度使用。
4. **真实花了多少钱？** —— 区分首付总额、最低周期、同周期月均折算、实际使用月份成本、一次性流量包及流量倍率。
5. **隐私、日志、冲突和退款怎么核？** —— 明确区分服务商声明、项目方确认、第三方观察与本站独立实测状态。
6. **推广与客观结论如何隔离？** —— 推广关系不影响类型向导、费用计算、冲突冻结或未实测标注；内置无推广构建 `PROMO_ENABLED=false` 物理剥离全部商业外链。

---

## 核心规模与实测指标

| 维度 | 实测值 | 说明 |
|---|---:|---|
| **静态 HTML 页面** | **156 页** | 生产 `sitemap.xml` 收录 **154 个**唯一规范页（排除 `/search/` 与 `/404.html`）；另配 `/rss.xml`、`site.webmanifest`、3 枚应用图标与 **20 张 `1200×630` PNG OG 图** |
| **万字核心支柱（`PILLAR`）** | **12,017 / 11,785 汉** | `/guide/how-to-choose-vpn/`（`strict:audit` / `content:audit` 双口径均高于 10,000 下限） |
| **核心枢纽（`SA_HUB`）** | **12 页** | `2,226–3,043` 有效汉字（中位 `2,498`） |
| **专题与指南（`TOPIC`）** | **24 页** | `945–1,473` 有效汉字（中位 `1,213`），首页 24/24 专题直达可见 |
| **实体档案（`ENTITY`）** | **107 页** | **79 家机场品牌档案**（`/brands/guangsuyun/` + `/brands/jc-002/` ～ `/brands/jc-079/`）+ **28 款代理客户端档案**（28/28 挂 HTTP 200 一手官方出处） |
| **品牌数据库对账** | **79 / 560 / 716** | 79 家档案（**34 家推广组** `JC-001..034` + **45 家中立非推广组** `JC-035..079` 永久 0 链接）、560 档套餐、716 报价分支（CNY 688 / USD 28）、18 条冲突与注记已冻结 |
| **去重与质量硬门禁** | **0 违例** | `crossPageDuplicateParagraphs=0`、`5-gram Jaccard>=0.80=0`（独立纯 `<p>` 复核最高 `0.7015`）、`constCols=0`、`title>48=0`、`desc<40=0`、`unparsedBold=0`、`dupH2=0` |
| **结构化数据与内链** | **156 / 156** | JSON-LD 0 语法错、非首页 `BreadcrumbList` 0 缺失、**148/148** `FAQPage` 与 DOM 逐字一致、`3,159` 内链边 0 断链 0 孤页、`BadPromoRel=0`、`BadExtRel=0` |
| **三模式构建与全文索引** | **153 页 / 33,207 词** | `preview`（`noindex`）、`production`（默认 `indexable=true`）、`no-promo`（`PROMO_ENABLED=false`），各自独立 Pagefind 索引；`privacy:audit` 扫描 **531 文件** `noPromoLeaks=0`、`Findings=0` |
| **单元测试与 6 视口 E2E** | **31/31 & 52/52** | `360–1920px` 零横向溢出、`CLS=0`、`LCP=344 ms`、浅灰小字对比度 `7.92–8.64:1`、`/brands/` 113 项操作链接触控高度 ≥ `29px`（`under24=0`）、0 控制台报错 |

> 离线 123,200 词候选词库（8 大方向各 15,400、24 个战略词各 1,120、50k SQLite 基准导入 `594.17 ms` / 筛选 P95 `0.47 ms` / 分页 P95 `3.63 ms`）及原始导入库、审计证据严格隔离在 `.gitignore` 排除的 `private/` 目录中，**永不进入公开仓库、构建产物或源码包**。

---

## 系统架构

```mermaid
flowchart LR
  A["脱敏数据快照 src/data/approved/"] --> B["Astro 5 静态构建"]
  P["授权推广链接 promo-links-approved.json"] -->|"仅 PROMO_ENABLED !== false"| B
  B --> C1["dist-production (INDEXABLE=true)"]
  B --> C2["dist-preview (INDEXABLE=false)"]
  B --> C3["dist-no-promo (PROMO_ENABLED=false)"]
  C1 --> D["Pagefind 中文全文索引 (153 页)"]
  C1 --> E["Cloudflare Pages / Apache 静态托管"]
```

### 目录结构

```text
.
├── .github/workflows/ci.yml       # 只检不部署的 GitHub Actions CI（Node 22）
├── .node-version                  # 固定 Node 22（Cloudflare Pages 零配置自动识别）
├── astro.config.mjs               # Astro 5 静态输出与尾斜杠规范配置
├── public/
│   ├── _headers                   # Cloudflare Pages 安全响应头与缓存策略（无 noindex）
│   ├── robots.txt                 # 生产默认 Allow: / + Sitemap
│   ├── site.webmanifest           # PWA 图标与站点元信息
│   ├── data/*.csv                 # 公开可复算成本研究 CSV 与输入模板
│   └── images/                    # WebP 首页装饰切片与 20 张 1200×630 PNG OG 图
├── src/
│   ├── components/                # 布局、导航、地图、向导、试算器、图表、FAQ 组件
│   ├── data/approved/             # 公开脱敏数据快照（与私有原始库物理隔离）
│   ├── layouts/                   # BaseLayout（含站点验证钩子）与 TopicLayout
│   ├── lib/                       # 费用公式、向导决策树、Schema、推广开关
│   └── pages/                     # 54 个路由模板（构建输出 156 个静态 HTML + RSS + Sitemap）
├── scripts/                       # 构建、导出、审计、基准、E2E、IndexNow 与打包脚本
├── tests/unit.test.mjs            # 31 项强制隔离单元测试
└── reports/                       # 第 26 章全量可复核 CSV/JSON/MD 审计报告与 Apache 指南
```

---

## 常用命令

环境要求：**Node.js >= 20**（推荐 Node 22，见 `.node-version`）。

```bash
npm install
npm run check               # Astro 同步 + tsc --noEmit + ESM 语法检查
npm run build               # 等同 npm run build:production（默认 INDEXABLE=true -> dist-production）
npm run build:preview       # 构建私有预览（INDEXABLE=false -> dist-preview + Pagefind）
npm run preview:serve       # 仅监听 127.0.0.1 启动 noindex 预览服务
npm run build:no-promo      # 构建无推广验证包（PROMO_ENABLED=false -> dist-no-promo + Pagefind）
npm run content:audit       # 正文有效汉字统计与质量扫描（支柱 >= 10,000）
npm run links:audit         # 构建产物真实内链图、24 专题覆盖与外链 rel 校验
npm run seo:audit           # Title / H1 / Canonical / JSON-LD / Sitemap / robots / _headers 审计
npm run strict:audit        # V4.3-Strict 全量硬门槛（去重 / 5-gram / FAQ / 恒定列 / 点击深度）
npm run reports:ch26        # 导出第 26 章全量报告
npm run privacy:audit       # 三套构建产物隐私隔离与零推广泄露审计
npm run indexnow            # IndexNow 安全预览（默认 --dry-run，不发外部请求）
npm test                    # 31 项隔离单元测试
npm run test:e2e            # headless Chrome 6 视口 + 交互 + Pagefind + WCAG 对比度验收
npm run release:check       # 检查交付资产与自动门禁
npm run package:private     # 清理旧包并打包单一纯净源码 ZIP（排除整个 private/）
```

---

## 部署上线（Cloudflare Pages 零配置）

仓库已按 Cloudflare Pages 零配置标准就绪（含 `.node-version=22`、`"engines": { "node": ">=20" }`、`public/_headers` 与默认 `INDEXABLE=true`）：

| Cloudflare Pages 配置项 | 填写值 |
|---|---|
| **Framework preset** | `Astro`（或 `None`） |
| **Build command** | `npm run build` |
| **Build output directory** | `dist-production` |
| **生产公网索引** | 默认开启（`INDEXABLE=true`；仅临时测试环境可设 `INDEXABLE=false`） |

### 环境变量钩子（按需填写，未设置时不输出任何占位符）

| 变量名 | 用途 |
|---|---|
| `INDEXABLE` | 默认 `true`；设为 `false` 时生成 `noindex, nofollow` 与 `Disallow: /` |
| `PROMO_ENABLED` | 默认 `true`；设为 `false` 时物理剥离全部 34 条推广外链 |
| `SITE_VERIFY_GOOGLE` / `SITE_VERIFY_BING` / `SITE_VERIFY_BAIDU` / `SITE_VERIFY_SHENMA` | 各搜索平台站长验证 `<meta>` 标签 |
| `INDEXNOW_KEY` | 仅在主动执行 `node scripts/indexnow.mjs --submit` 时使用（默认 `--dry-run`） |

### Apache 静态部署

完整 `.htaccess` 示例（含单跳 301、真实 404、WASM/WebManifest MIME、仅 `/_astro/*` 不可变缓存与回滚步骤）见 [reports/APACHE-DEPLOYMENT.md](reports/APACHE-DEPLOYMENT.md)。

---

## 商业独立性与数据隔离

- **推广披露**：首页商业区、`JC-001` 光速云及已授权 `JC-002..JC-034` 档案均显著标注 `商业推广 · 可能获得佣金` 及 `含推广链接，通过链接注册可能为本站带来佣金`，统一使用 `target="_blank" rel="nofollow sponsored noopener"`。
- **非推广永久保护**：`JC-035..JC-079` 标记为中立非推广组，全站任何构建下永久 **0 条推广外链**。
- **未执行项诚实声明**：分市场实时 SERP 快照与多地区节点测速为 `BLOCKED`；8 站跨站正文查重、真实 GSC/Bing 数据（保持 `null`）、真实用户现场 INP 与 Apache 实机验证为 `NOT_RUN`；人工编辑终审及 `vpnzhinan.my` 同名品牌核查为 `NEEDS_HUMAN_REVIEW`。
- **联系与纠错**：Telegram `@XXFF555333` · 纠错页 `/contact/` · 商业披露页 `/disclosure/`。

---

<div align="center">

<sub>VPN指南（VPN Compass）· 仅基于可核验资料与透明计算逻辑 · 自动化检查不冒充人工终审</sub>

</div>
