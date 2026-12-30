# BASELINE.md — 基线快照与回滚说明

- **审计时间**：2026-12-30（UTC+8）
- **目标工程目录**：`vpnzhinan.com`（本地相对项目根目录）
- **初始状态**：空目录，无既有源码、无 `package.json`、无锁文件、无 `.git` 仓库、无历史构建产物、无历史 URL、无用户未提交修改。
- **覆盖风险**：NONE（无其他站点工程，未发生任何覆盖）。
- **源附件目录**：`../机场品牌信息`（只读访问，未修改或删除任何原件；已登记 SHA-256 至 `private/raw/attachments-manifest.json`）。
- **运行环境基线**：
  - OS：macOS 13.7.8（Build 22H730, x64）
  - CPU：Intel Core i7-7820HQ @ 2.90GHz（8 线程）
  - RAM：16 GB（17,179,869,184 bytes）
  - Node.js：v24.11.1（含内置 `node:sqlite`）
  - npm：10.9.2
  - Python：3.9.6
  - 系统 SQLite CLI：3.39.5
  - 浏览器：本地已安装 Google Chrome（用于 `playwright-core` 无头实机测试）
- **回滚说明**：本项目为全新独立工程。任何阶段如需回退，可基于 `git init` 后的本地提交或清空新建产物并保留 `../机场品牌信息` 原件。未执行任何远程 Git 操作或生产环境变更。
