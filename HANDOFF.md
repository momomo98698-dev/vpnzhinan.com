# HANDOFF.md — 断点续建与人工接手清单

## 1. 工程当前状态

- 本地工程已完整可构建、可测试、可预览（`npm run preview:serve` 仅监听 `127.0.0.1` 并发送 `X-Robots-Tag: noindex, nofollow`）。
- 双产物目录已就绪：`dist-preview/`（`INDEXABLE=false`）与 `dist-production/`（默认 `INDEXABLE=true`）。
- 私有源码归档位于 `private-release/vpnzhinan-com-v1.1-private.zip`（不含 `node_modules/`、`dist*`、`.git/`、`.DS_Store`、`*.log` 与临时基准库）。

## 2. 尚未执行（需人工授权或外部环境）

1. **真人编辑与法务复核（`NEEDS_HUMAN_REVIEW`）**：AI 自动审核不冒充人工审核；正式发布前请人工复核万字支柱、光速云披露表述及同名站点 `vpnzhinan.my` 区分风险。
2. **分市场 SERP 与 GSC/Bing 数据（`BLOCKED` / `NOT_RUN`）**：使用 `private/evidence/gsc-template.csv` 与 `bing-template.csv` 在获授权后导入真实导出。
3. **跨站正文查重（`NOT_RUN`）**：获授权获取另外 8 个站点正文导出后，按 `reports/CROSS-SITE-AUDIT.json` 阈值执行段落哈希与 TF-IDF 对比。
4. **独立性能测速（`BLOCKED`）**：若后续具备自有/授权测试环境，可按 `机场品牌图表样式 V4.1` G01/G02 补测并回填。
5. **Apache 实机部署与索引提交（`NOT_RUN`）**：按 `reports/APACHE-DEPLOYMENT.md` 在获明确部署授权后执行，勿自动推送或提交搜索引擎。

## 3. 推荐的后续接续命令

- 本地预览：`npm run preview:serve`
- 重新导入更新后的品牌数据库：`SOURCE_DB_PATH=/path/to/updated.txt npm run data:import && npm run data:validate && npm run research:recalculate`
- 外部关键词引擎 V5.0 就绪后，直接读取/同步 `private/keywords/keyword_engine.sqlite` 或 `private/keywords/keyword-master.json`。
- 定期手动检查（不启用 cron）：`npm run growth:weekly`
