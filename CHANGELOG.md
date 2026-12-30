# CHANGELOG.md

## v1.1.0 — 2026-12-30（首期本地工程落地与私有交付）

- **Phase 00**：完成空目录基线审计、9/11 源附件 SHA-256 校验、缺失项 #10/#11 登记及 `PROJECT.md` / `BASELINE.md` / `DATA-AUDIT.md` / `DECISIONS.md` / `SITE-DNA.md` 建档。
- **Phase 01**：建立分市场 SERP 快照台账（诚实标记 `BLOCKED`/`NOT_RUN`）、代表页复核清单、同名站点 `vpnzhinan.my` 识别风险与 `CROSS-SITE-AUDIT`（`NOT_RUN`）框架。
- **Phase 02**：搭建 Astro 5 静态工程、方案 A V1.1 视觉系统（`#14532D`/`#FACC15`/`#FCF9EF`/`#10291D`/`#DBEAD7`）、原创指南针 Logo、分层 SVG 地图插画、70/30 场景路线与纸质票据卡、光速云商业推广隔离卡、6 链接营地页脚。
- **Phase 03**：交付全部 24 个首批专题（A01–A08、B01–B08、C01–C08）、治理辅助页及万字核心支柱 `/guide/how-to-choose-vpn/`（**11,785 有效汉字**）。
- **Phase 04**：通过 `node:sqlite` 幂等导入 79 家品牌、560 条套餐、716 个报价分支、34 家推广链接、45 家非推广零链接及 14 条 P0 冻结冲突；完成可复算成本研究 `RES-2026-USAGE-COST-01`（含 CSV 与 Observatory 图 G13/G15）。
- **Phase 05**：上线纯本地无推广权重 `VPN 类型向导` 与 `费用/倍率试算器`（含无 JS 静态降级表）、Pagefind 单一静态搜索索引（37 页 / 11,991 词）、兼容 V5.0 接口的本地 SQLite 关键词引擎与手动离线增长脚本。
- **Phase 06**：完成 20/20 单元测试、50,000 行 × 3 轮性能基准测试（全部远超预算）、真实 headless Chrome 34/34 E2E 检查与 8 张实机截图、SEO 0 问题、隐私隔离 0 漏出（含 Test 16 金丝雀验证）及真实内链图（761 条边 / 0 断链 / 0 孤页）。
- **Visual Polish**：修复工具页全局 `.plans-summary-bar` 与 `.quick-pill` 样式、增强首页场景探索路线黄色虚线可见度、修复全页截图滚动偏移并精确校验 Pagefind 金丝雀短语。
- **Phase 07**：输出 `ACCEPTANCE.md`、`README.md`、`HANDOFF.md`、`APACHE-DEPLOYMENT.md` 并打包 `private-release/vpnzhinan-com-v1.1-private.zip`。
- **V1.1 深化补齐（同日续建）**：
  - 接收附件 #10（方案 A V1.1 首页确认图）并完成 1:1 水彩构图还原（16 个纯装饰无文字切片，全部文字/搜索/路标为真实 HTML/CSS/SVG），全部切片转为 WebP（`822.5 KB → 82.1 KB`，节省 `90%`）。
  - 深化全部 13 个较短 B/C 专题（`B01–B07`、`C02`、`C04–C08`），补齐对照表、停止条件与同步 `FAQPage` JSON-LD，所有 24 专题正文均达 `600–1,058` 汉字。
  - `/clients/` 补齐 28 款客户端实体核查表与纯前端平台筛选；`/pricing/` 新增 USD（28 分支）独立分币种统计；`/brands/` 新增 14 条 P0 冲突冻结分类汇总；`/research/usage-cost/` 新增 Observatory 图 G16。
  - 新增跨站查重 CLI `scripts/cross-site-audit.mjs`（段落哈希 + 4-gram Jaccard + TF-IDF 余弦）与台湾繁体中文独立术语包 `private/keywords/zh-hant-tw-glossary.json`。
  - 单元测试扩展至 **24/24 PASS**，`test:e2e` **34/34 PASS**（`CLS=0`，`LCP=476 ms`），`links:audit` 728 边 / 0 断链 / 0 孤页，`release:check` 37 资产 / 7 门禁全过。
- **Mode C｜V4.3-Strict 全站深度升级与硬门槛通过（同日）**：
  - 将光速云卡片第 3 列由「实测 / 未测试」修订为「核验 / 资料已确认 / 未经独立测速」（严格不冒充实测）。
  - 逐页原创扩写 12 个 S/A 核心页（均达 `2,226–3,043` 有效汉字，底线 `2,200`）与 14 个专题/知识/研究页（均达 `1,127–1,377` 有效汉字，底线 `900`）；万字支柱维持 `12,017`（`content:audit` `11,785`）；修复 `/billing/` 恒定表列与个别繁体/错别字。
  - 在首页「研究与文章」面板底部新增轻量 `quick-util-strip` 直达 `/tools/cost/`、`/research/`、`/research/usage-cost/`、`/brands/`、`/search/`，使全站 39 个可达页面从首页点击深度全部降至 `≤1`（同时保持页脚严格 6 个治理链接）。
  - 新增 `scripts/strict-audit-v43.mjs`（`npm run strict:audit`）与 `scripts/generate-ch26-reports.mjs`（`npm run reports:ch26`），导出第 26 章全部精确文件名报告（含 113 条 `ANSWER-REGISTRY.json` 与 `BEFORE-AFTER-V43.md`）。
  - 复测全过：Pagefind 37 页 / **26,454 词**，24/24 单测，34/34 E2E（`CLS=0`，`LCP=488 ms`），跨页重复段 `0`、高相似对 `0`、恒定列 `0`、`maxDepth=1`、`release:check` 37 资产 / 7 门禁全过。
- **SEO 扩容标准升级 + 零缺口终验收口（同日）**：
  - 离线词库扩建至 **`123,200`** 唯一规范词（8 大方向各 `15,400`、`duplicates=0`、metrics 全 `null`、24 个 P0/P1 战略词各 `1,120`）并严格隔离在 `private/reports/`；`.gitignore` 与源码 ZIP 整体排除 `private/`；新增只检不部署 `.github/workflows/ci.yml`。
  - 新增 10 个高意图入口页（`/learn/protocols/`、`/learn/dns-leak/`、`/learn/bandwidth-multiplier/`、`/help/import-subscription/` 及六大平台 `/clients/<os>/`，均达 `945–1,473` 有效汉字）与 28 个客户端实体页（`/clients/<slug>/`），全站达 **78 HTML / 76 Sitemap 规范 URL / Pagefind 75 页 30,965–30,970 词**。
  - 实现 `PROMO_ENABLED=false`（`build:no-promo`）物理隔离构建与独立全文索引，`privacy:audit` 扫描 **297 个文件**，`noPromoLeaks=0`、`Findings=0`。
  - 修复 403/404 外链并补齐 **28/28 客户端实体页一手官方 HTTP 200 出处**；生成 **20 张 `sharp` 定制 `1200×630` PNG OG 图** + 3 枚应用图标 + `site.webmanifest` + `/rss.xml`；全站 `<title><=48`、`<meta description>>=40`、非首页 `BreadcrumbList` 零缺失、内容/研究/工具/实体 `FAQPage` 零缺失；`/clients/` `/brands/` `/research/` 补齐 `ItemList`；`/tools/cost/` 新增 CNY 市场中位数位置条。
  - 优化浅灰披露小字对比度至 **`7.92–8.64:1`**（WCAG AA/AAA）；**30/30 单测 PASS**、**48/48 6 视口 Chrome E2E PASS**（`CLS=0`、`LCP=272 ms`）；重打纯净源码包 `private-release/vpnzhinan-com-v1.1-src.zip`（`1.05 MB`）。
- **79 家品牌独立档案开放 + V4.2 审计收口 + GitHub 发布就绪（同日）**：
  - 开放 `JC-002..079` 独立档案页 `/brands/jc-XXX/`（保留 `JC-001` 手工 `/brands/guangsuyun/`），联动 `/brands/` 79 家交互筛选总表与 79 项 `ItemList`；34 条已授权推广链接存放在 `src/data/approved/promo-links-approved.json`（仅在 `PROMO_ENABLED !== 'false'` 时输出并带 `nofollow sponsored noopener`），`JC-035..079` 永久 0 链接，`dist-no-promo/` 0 泄露。
  - 基于 V4.2 预防性只读审计结果修复全部本地发现：强化每品牌真实字段差异分析（独立纯 `<p>` 5-gram Jaccard 最高 `0.7015`，`>=0.80` 为 `0`）；清理 `/brands/` 过时文案并统一 `no-promo` 徽章；`scripts/pages-matrix.mjs` 扩至 **154/154** 规范页；`public/_headers` 补 `/rss.xml` 与 `/site.webmanifest`；Apache 示例仅 `/_astro/*` 设不可变缓存；`/brands/` 113 项操作链接抬高至 `minH=29px` 并加 `aria-label`；`/404.html` 移除冗余 canonical；重命名 `promo_group_no_link` → `promo_group_linked`。
  - 新增 `BaseLayout.astro` 零占位搜索验证环境变量钩子与 `scripts/indexnow.mjs`（默认 `--dry-run`）。
  - 终验：**156 HTML / 154 Sitemap / Pagefind 153 页 33,207–33,208 词 / `privacy:audit` 531 文件 0 泄露 / 31/31 单测 / 52/52 E2E（`CLS=0`、`LCP=344 ms`） / 1.56 MB 纯净源码 ZIP**。
