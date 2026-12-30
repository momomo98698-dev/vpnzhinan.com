# PROGRESS.md — 工程进度记录

- **2026-12-30 Phase 00**：完成空目录基线审计、9/11 附件 SHA-256 校验与缺项登记（#10 首页图、#11 外部词库 V5.0）。
- **2026-12-30 Phase 01**：建立 SERP 台账（`BLOCKED`/`NOT_RUN`）、9 个代表页复核、站点登记与跨站查重框架（`NOT_RUN`）。
- **2026-12-30 Phase 02**：搭建 Astro 5 静态架构、方案 A V1.1 视觉系统、原创指南针 Logo、分层 SVG 地图与场景路线首页、光速云隔离推广卡与 6 链接营地页脚。
- **2026-12-30 Phase 03**：交付全部 24 首批专题（A01–A08/B01–B08/C01–C08）、全部辅助治理页与万字核心支柱 `/guide/how-to-choose-vpn/`（11,785 有效汉字）。
- **2026-12-30 Phase 04**：完成 79 家品牌库 SQLite 幂等导入对账（560 套餐 / 716 报价 / 34 推广 / 45 非推广 0 链接 / 14 条 P0 冻结冲突）与原创成本研究 `RES-2026-USAGE-COST-01` 复算及 CSV/SVG 图表。
- **2026-12-30 Phase 05**：完成纯本地类型向导、费用试算器、Pagefind 单一索引（37 页 / 11,991 词）、兼容 V5.0 接口的本地 SQLite 关键词引擎与手动离线增长脚本。
- **2026-12-30 Phase 06**：完成 `tsc`、ESM 语法、内容质量（0 错）、真实内链图（761 边 / 0 断链 / 0 孤页）、SEO 审计（0 问题）、隐私隔离审计（120 文件 / 0 漏出）、50,000 行 × 3 轮性能基准（全部远优于预算）、20/20 单元测试与 headless Chrome 34/34 E2E（含 8 张截图与视觉修复复测）。
- **2026-12-30 Phase 07**：完成全部最小交付文档、门禁核验与 `private-release/vpnzhinan-com-v1.1-private.zip` 打包。
- **2026-12-30 V1.1 深化补齐**：完成确认图 #10 水彩 1:1 还原与 WebP 压缩（省 `90%`）、深化 13 个 B/C 专题（均配表格与 `FAQPage`）、补齐 `/clients/` 28 款实体与平台筛选、`/pricing/` USD 隔离统计、`/brands/` 14 条冲突汇总、G16 流量倍率图、跨站查重 CLI、台湾繁体独立术语包及 24/24 单测。
- **2026-12-30 Mode C｜V4.3-Strict 达标收口**：光速云卡第 3 列按用户确认改为「核验 / 资料已确认 / 未经独立测速」；全部 12 个 `SA_HUB`（`2,226–3,043` 汉字）与 14 个 `TOPIC`（`1,127–1,377` 汉字）及支柱页（`12,017` / `11,785` 汉字）全部通过硬门槛；修复 `/billing/` 恒定表列；首页新增 `quick-util-strip` 使全站 `maxDepth=1`；生成第 26 章全量核心与派生报告（113 条 `ANSWER-REGISTRY.json`、746 条内链边、Pagefind 26,454 词）；复测 `check` / 双构建 / `strict:audit` / 24 单测 / 34 E2E / `release:check` 全绿。
- **2026-12-30 SEO 扩容与零缺口终验**：离线词库扩容至 `123,200`（8×15,400，24 战略词各 1,120，metrics 全 null，隔离于 `private/reports/`）；`.gitignore` 与纯净源码 ZIP 整体排除 `private/`；补 `.github/workflows/ci.yml`（只检不部署）；新增 10 高意图入口 + 28 客户端实体页（78 HTML / 76 Sitemap）；28/28 客户端挂载 HTTP 200 一手官方出处；生成 20 张 `1200×630` OG PNG + 应用图标 + Manifest + `/rss.xml` + `ItemList` + 费用中位数位置条；修复 `<title><=48`、`desc>=40`、非首页 `BreadcrumbList` 零缺失、内容/研究/工具/实体 `FAQPage` 零缺失、WCAG 对比度 `7.92–8.64:1`。
- **2026-12-30 79 品牌全量独立档案 + V4.2 预防性审计收口 + 上线就绪**：开放全部 79 家独立档案（`JC-001` `/brands/guangsuyun/` + `JC-002..079` `/brands/jc-XXX/`），按项目方授权仅在推广组 `JC-001..034` 启用 34 条逐字一致外链（`nofollow sponsored noopener`），`JC-035..079` 永久 0 链接，`dist-no-promo/` 物理剥离 0 泄露；完成 V4.2 只读审计并修复全部 5 项本地发现（纯 `<p>` 5-gram 最高降至 `0.7015`、`/brands/` 文案与 `no-promo` 徽章对齐、154/154 `PAGE-KEYWORD-MATRIX.json` 同步、`_headers` 补齐 `/rss.xml` & `/site.webmanifest`、Apache 仅 `/_astro/*` 不可变缓存、`/brands/` 113 项操作链接触控高度 `minH=29px`、`404.html` 移除冗余 canonical）；新增零占位搜索验证钩子与 `npm run indexnow`（默认 `--dry-run`）。终验：**156 HTML / 154 Sitemap / Pagefind 153 页 33,207–33,208 词 / `privacy:audit` 531 文件 0 泄露 / 31/31 单测 / 52/52 6 视口 E2E / 1.56 MB 纯净源码 ZIP**。
