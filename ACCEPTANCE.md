# ACCEPTANCE.md — 最终验收矩阵（V1.1 79 品牌全量上线就绪版）

验收日期：2026-12-30。状态严格使用：`PASS` / `FAIL` / `BLOCKED` / `NOT_RUN` / `NEEDS_HUMAN_REVIEW` / `NOT_APPLICABLE`。

| 验收维度 | 状态 | 实际结果与证据路径 |
|---|---|---|
| Phase 00 工程/附件/基线审计 | PASS | 空目录无覆盖；10/11 附件已登记 SHA-256（仅缺 #11 外部词库 V5.0），见 `DATA-AUDIT.md`、`BASELINE.md` |
| 离线 120k 词库扩容与物理隔离 | PASS | **`123,200`** 唯一规范词（8 大方向各 `15,400`，`duplicates=0`，metrics 全 `null`）、24 个战略词各 **`1,120`**；仅写 `private/reports/`，`.gitignore` 与源码 ZIP 排除整个 `private/` |
| 50,000 行隔离 SQLite 基准 | PASS | 导入 `594.17 ms`、重导幂等 `233.06 ms`（新增 `0`）、筛选 P95 `0.47 ms`、分页 P95 `3.63 ms`、内存增量 `1.63 MB`（见 `private/reports/KEYWORD-BENCHMARK-50K.json`） |
| 品牌数据库导入与全量 79 档案 | PASS | **79 家独立档案**（`/brands/guangsuyun/` + `/brands/jc-002/`～`jc-079/`）/ **560 套餐** / **716 报价分支**（CNY 688 / USD 28）/ **34 家授权推广链接**（解码后 34/34 逐字一致、`nofollow sponsored noopener`）/ **45 家中立非推广 0 链接** / **18 条冲突与注记已冻结** |
| 静态页面规模、24 专题与点击深度 | PASS | **156 个静态 HTML 页 / 154 个 Sitemap 规范 URL**；24/24 专题首页直达可见、页脚严格 **6** 链接、`coreNav clickDepth > 1 = 0`（全站 `overallMaxDepth = 2`） |
| 全站深度与去重硬门槛（`strict:audit` + 独立 5-gram） | PASS | 支柱 `12,017`（`content:audit` `11,785`）；12 `SA_HUB` **`2,226–3,043`**；24 `TOPIC` **`945–1,473`**；2 `AGG` **`813–929`**；107 `ENTITY`（79 品牌 + 28 客户端）**`293–758`**；跨页重复段 **`0`**、`5-gram >=0.80` **`0`**（独立纯 `<p>` 复核最高 `0.7015`）、恒定列 **`0`** |
| 结构化数据、Meta 与 OG 定制图 | PASS | `<title>>48` **`0`**、`<meta description><40` **`0`**、非首页 `BreadcrumbList` 缺失 **`0`**、**148/148** `FAQPage` 与 DOM 逐字一致、`/clients/` `/brands/` `/research/` 含 `ItemList`、**20 张 `1200×630` PNG OG 图** + 3 枚应用图标 + `site.webmanifest` + `/rss.xml`；`/404.html` 移除冗余 canonical |
| V4.2 预防性审计本地项收口 | PASS | 已修复 `ISS-001`（纯 `<p>` 去模板化 5-gram 降至 `<=0.7015`）、`ISS-002`（`/brands/` 过时文案与 `no-promo` 徽章一致）、`ISS-003`（`PAGE-KEYWORD-MATRIX.json` 覆盖 154/154）、`ISS-004`（`_headers` 补 `/rss.xml` 与 `/site.webmanifest`，Apache 仅 `/_astro/*` immutable）、`ISS-005`（`/brands/` 113 项操作链接触控高度 `minH=29px`、`under24=0`）、`ISS-007`（`promo_group_linked` + `404.html` 无 canonical） |
| 外部官方权威引用 HTTP 200 核验 | PASS | 原 403/404 外链已替换，28/28 客户端挂载 HTTP `200` 一手官方出处；7 条 Google/Bing 规则参考文档于 `2026-12-30` 复核均为 HTTP `200` |
| 三模式构建与隐私/零推广隔离 | PASS | `preview`（`noindex`）、`production`（默认 `indexable=true`）、`no-promo`（`PROMO_ENABLED=false`），各自独立 Pagefind 全文索引（**153 页 / 33,207–33,208 词**）；`privacy:audit` 扫描 **531 文件**，`noPromoLeaks=0`、`Findings=0` |
| 内链图与第 26 章全量报告 | PASS | `links:audit` **`3,159` 边 / `0` 断链 / `0` 孤页 / `0` 违规 `rel`**；`reports:ch26` 输出 `156` 页 / `3,163` 边 / `598` 条 `ANSWER-REGISTRY.json` |
| 搜索验证钩子与 IndexNow 安全脚本 | PASS | `BaseLayout.astro` 预留 `SITE_VERIFY_GOOGLE/BING/BAIDU/SHENMA` 零占位钩子；`npm run indexnow` 默认 `--dry-run`（154 URL，0 外部请求） |
| 类型检查与 CI 收口 | PASS | `npm run check` 0 错；只检不部署 `.github/workflows/ci.yml` 就绪（本机 Node 24 下直跑 `@astrojs/check` 有上游 `convertToTsx` 兼容 bug，CI 固定 Node 22） |
| 31 项隔离单元测试 | PASS | **`31 / 31 PASS`**（`tests/unit.test.mjs`） |
| 6 视口真实 Chrome E2E / CWV / WCAG 对比度 | PASS | **`52 / 52 PASS`**（`360–1920px`、`CLS=0`、`LCP=344 ms`、浅灰小字对比度 **`7.92–8.64:1`**、`/brands/` 与 `jc-002/007/035` 交互实测、9 张截图） |
| 分市场 Top10 SERP 直接快照 | BLOCKED | 无授权直接采样接口，未知指标保持 `null` |
| 独立多地区网络性能实测 | BLOCKED | 无自有/授权测速环境，全部品牌如实标注「未经独立测速」 |
| 跨站 8 站正文查重 | NOT_RUN | 未获授权正文；CLI `scripts/cross-site-audit.mjs` 已就绪 |
| 真实 GSC/Bing 数据 / 现场 INP / AI 引用观测 / Apache 实机 | NOT_RUN | 词库 metrics 保持 `null`；无服务器环境（附 `reports/APACHE-DEPLOYMENT.md`） |
| 真人审核 / `vpnzhinan.my` 同名风险 / 正式部署与索引提交 | NEEDS_HUMAN_REVIEW | 自动化检查不冒充人工审核；GitHub 推送按用户指令执行，Cloudflare Pages 托管与索引提交待登录授权 |
| 纯净源码 ZIP | PASS | `private-release/vpnzhinan-com-v1.1-src.zip`（**1.56 MB**，严格排除 `private/`、`node_modules/`、`dist*`、`.git/`） |
