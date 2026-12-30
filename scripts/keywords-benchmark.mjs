#!/usr/bin/env node
/**
 * Phase 06 — Isolated 50,000-Row Synthetic Keyword Performance Benchmark (3 Rounds)
 *
 * Strictly isolated from public site, real keyword DB, and Pagefind index!
 * Uses deterministic seeded PRNG. Records CPU, RAM, OS, Node, SQLite versions,
 * wall time, P50, P95, and peak RSS memory for every operation against budgets:
 *   - 50,000 batch import: < 60,000 ms
 *   - Indexed filter P95: <= 300 ms
 *   - Pagination P95: <= 200 ms
 *   - 50,000 CSV export: < 30,000 ms
 *   - Offline clustering & mapping: < 300,000 ms (5 min)
 *   - Peak RSS memory: <= 1024 MB
 */
import fs from 'node:fs';
import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { initKeywordDb, normalizeKeyword, classifyIntentAndRoute, createFtsTable } from './lib/keyword-engine.mjs';

const TARGET_ROWS = 50000;
const ROUNDS = 3;
const SEED_BASE = 20261230;

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function pct(arr, p) {
  const s = [...arr].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return Number(s[idx].toFixed(2));
}

const HEADS = ['VPN', '机场', '代理IP', '加速器', 'WireGuard', 'Clash', 'sing-box', 'SOCKS5', '光速云', '路由器VPN'];
const MODS = ['推荐', '多少钱', '月付', '年付', '退款', '怎么选', '评测', '对比', '安全吗', '速度慢', '连接失败', '分流', '无日志', '隐私政策', '客户端'];
const CTXS = ['2026', '新手', '手机', '电脑', 'iPhone', 'Android', 'Windows', 'macOS', 'Linux', 'OpenWrt', '远程办公', '公共WiFi', '视频会议', '轻度使用', '出差', '香港', '新加坡', '台湾', '全球', '多设备'];

function generateRows(seed, count) {
  const rand = makeRng(seed);
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const h = HEADS[Math.floor(rand() * HEADS.length)];
    const m = MODS[Math.floor(rand() * MODS.length)];
    const c = CTXS[Math.floor(rand() * CTXS.length)];
    const raw = `${c} ${h} ${m} #${i}`;
    out[i] = {
      keywordId: `SYN-${String(i).padStart(6, '0')}`,
      raw,
      norm: normalizeKeyword(raw),
      sourceType: 'synthetic_benchmark',
      market: i % 4 === 0 ? 'zh-HK' : i % 4 === 1 ? 'zh-TW' : i % 4 === 2 ? 'zh-SG' : 'zh-CN',
      language: i % 4 === 1 ? 'zh-Hant' : 'zh-Hans',
      device: i % 2 === 0 ? 'desktop' : 'mobile',
      entityId: h === '光速云' ? 'JC-001' : null,
      conflict: i % 100 === 0 ? 1 : 0,
    };
  }
  return out;
}

const roundResults = [];
let peakRssMB = 0;
const sampleRss = () => {
  const mb = process.memoryUsage().rss / (1024 * 1024);
  if (mb > peakRssMB) peakRssMB = mb;
};

let sqliteVersion = 'unknown';

for (let round = 1; round <= ROUNDS; round++) {
  const dbFile = `private/keywords/benchmark-r${round}.sqlite`;
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(dbFile + suffix)) fs.unlinkSync(dbFile + suffix);
  }
  const db = initKeywordDb(dbFile);
  createFtsTable(db);
  sqliteVersion = db.prepare('SELECT sqlite_version() AS v').get().v;

  const rows = generateRows(SEED_BASE + round, TARGET_ROWS);
  sampleRss();

  // 1. Batch Import (50,000 rows)
  const ins = db.prepare(`
    INSERT INTO keywords (
      keywordId, rawKeyword, normalizedKeyword, sourceType, market, language, device,
      entityId, siteId, ownerDomain, crossSiteConflict, updatedAt
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(normalizedKeyword) DO NOTHING
  `);
  const tImport0 = performance.now();
  db.exec('BEGIN');
  for (const r of rows) {
    ins.run(r.keywordId, r.raw, r.norm, r.sourceType, r.market, r.language, r.device, r.entityId, 'site-vpnzhinan-com', 'vpnzhinan.com', r.conflict, '2026-12-30');
  }
  db.exec('COMMIT');
  const importMs = performance.now() - tImport0;
  sampleRss();

  // 2. Dedup / Idempotent Re-import (1000 dup rows)
  const tDup0 = performance.now();
  db.exec('BEGIN');
  let dupChanges = 0;
  for (let i = 0; i < 1000; i++) {
    const r = rows[i];
    dupChanges += ins.run(r.keywordId, r.raw, r.norm, r.sourceType, r.market, r.language, r.device, r.entityId, 'site-vpnzhinan-com', 'vpnzhinan.com', r.conflict, '2026-12-30').changes;
  }
  db.exec('COMMIT');
  const dedupReimportMs = performance.now() - tDup0;

  // 3. Offline Clustering & URL Mapping (50,000 rows)
  const tCluster0 = performance.now();
  const selAll = db.prepare('SELECT keywordId, normalizedKeyword FROM keywords').all();
  const updMap = db.prepare('UPDATE keywords SET clusterId=?, intent=?, primaryURL=?, pageType=?, depthLevel=?, priority=?, journeyStage=? WHERE keywordId=?');
  db.exec('BEGIN');
  for (const row of selAll) {
    const mapped = classifyIntentAndRoute(row.normalizedKeyword);
    updMap.run(mapped.clusterId, mapped.intent, mapped.primaryURL, mapped.pageType, mapped.depthLevel, mapped.priority, mapped.journeyStage, row.keywordId);
  }
  db.exec('COMMIT');
  const clusterMs = performance.now() - tCluster0;
  sampleRss();

  // 4. Populate FTS5 index
  const tFtsBuild0 = performance.now();
  db.exec('INSERT INTO keywords_fts(keywordId, rawKeyword, normalizedKeyword) SELECT keywordId, rawKeyword, normalizedKeyword FROM keywords;');
  const ftsBuildMs = performance.now() - tFtsBuild0;

  // 5. Indexed Filter Latency (30 iterations)
  const filterStmt = db.prepare('SELECT keywordId, rawKeyword, primaryURL, priority FROM keywords WHERE market=? AND language=? AND priority=? LIMIT 50');
  const filterTimes = [];
  for (let i = 0; i < 30; i++) {
    const t0 = performance.now();
    filterStmt.all(i % 2 === 0 ? 'zh-CN' : 'zh-HK', 'zh-Hans', i % 3 === 0 ? 'P0' : 'P1');
    filterTimes.push(performance.now() - t0);
  }

  // 6. Pagination Latency (30 iterations across offsets)
  const pageStmt = db.prepare('SELECT keywordId, rawKeyword, clusterId FROM keywords ORDER BY keywordId LIMIT 50 OFFSET ?');
  const pageTimes = [];
  for (let i = 0; i < 30; i++) {
    const t0 = performance.now();
    pageStmt.all(i * 1000);
    pageTimes.push(performance.now() - t0);
  }

  // 7. Cross-site conflict query & Brand entity query
  const tConflict0 = performance.now();
  const conflictCount = db.prepare('SELECT COUNT(*) AS c FROM keywords WHERE crossSiteConflict=1').get().c;
  const conflictMs = performance.now() - tConflict0;

  const tEntity0 = performance.now();
  const entityCount = db.prepare("SELECT COUNT(*) AS c FROM keywords WHERE entityId='JC-001'").get().c;
  const entityMs = performance.now() - tEntity0;

  // 8. Full-text search latency (20 iterations)
  const ftsStmt = db.prepare('SELECT keywordId, rawKeyword FROM keywords_fts WHERE keywords_fts MATCH ? LIMIT 20');
  const ftsTimes = [];
  const ftsQueries = ['VPN', '机场', '光速云', '月付', '退款', 'WireGuard', 'Clash', '分流', '隐私政策', '连接失败'];
  for (let i = 0; i < 20; i++) {
    const t0 = performance.now();
    ftsStmt.all(ftsQueries[i % ftsQueries.length]);
    ftsTimes.push(performance.now() - t0);
  }

  // 9. Incremental update + checkpoint resume simulation (1000 new rows)
  const tInc0 = performance.now();
  db.exec('BEGIN');
  for (let i = 0; i < 1000; i++) {
    const id = `INC-${i}`;
    ins.run(id, `增量测试 VPN ${i}`, `增量测试 vpn ${i}`, 'synthetic_inc', 'zh-CN', 'zh-Hans', 'desktop', null, 'site-vpnzhinan-com', 'vpnzhinan.com', 0, '2026-12-30');
  }
  db.exec('COMMIT');
  const incUpdateMs = performance.now() - tInc0;

  // 10. CSV Export (50,000+ rows)
  const csvOut = `private/keywords/benchmark-r${round}.csv`;
  const tCsv0 = performance.now();
  const exportRows = db.prepare('SELECT keywordId, rawKeyword, normalizedKeyword, market, language, device, clusterId, primaryURL, priority FROM keywords').all();
  const lines = ['keywordId,rawKeyword,normalizedKeyword,market,language,device,clusterId,primaryURL,priority'];
  for (const er of exportRows) {
    lines.push(`${er.keywordId},"${er.rawKeyword}","${er.normalizedKeyword}",${er.market},${er.language},${er.device},${er.clusterId},${er.primaryURL},${er.priority}`);
  }
  fs.writeFileSync(csvOut, lines.join('\n'));
  const csvExportMs = performance.now() - tCsv0;
  sampleRss();

  db.close();
  // Clean up isolated synthetic files immediately so they never leak into repo or backups
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(dbFile + suffix)) fs.unlinkSync(dbFile + suffix);
  }
  if (fs.existsSync(csvOut)) fs.unlinkSync(csvOut);

  roundResults.push({
    round,
    rowCount: TARGET_ROWS,
    dupReimportInserted: dupChanges,
    importMs: Number(importMs.toFixed(2)),
    dedupReimportMs: Number(dedupReimportMs.toFixed(2)),
    clusterAndMapMs: Number(clusterMs.toFixed(2)),
    ftsBuildMs: Number(ftsBuildMs.toFixed(2)),
    filterP50Ms: pct(filterTimes, 50),
    filterP95Ms: pct(filterTimes, 95),
    paginationP50Ms: pct(pageTimes, 50),
    paginationP95Ms: pct(pageTimes, 95),
    ftsP50Ms: pct(ftsTimes, 50),
    ftsP95Ms: pct(ftsTimes, 95),
    conflictQueryMs: Number(conflictMs.toFixed(2)),
    conflictCount,
    entityQueryMs: Number(entityMs.toFixed(2)),
    entityCount,
    incrementalUpdate1000Ms: Number(incUpdateMs.toFixed(2)),
    csvExportMs: Number(csvExportMs.toFixed(2)),
  });
}

const maxImport = Math.max(...roundResults.map((r) => r.importMs));
const maxFilterP95 = Math.max(...roundResults.map((r) => r.filterP95Ms));
const maxPageP95 = Math.max(...roundResults.map((r) => r.paginationP95Ms));
const maxCsv = Math.max(...roundResults.map((r) => r.csvExportMs));
const maxCluster = Math.max(...roundResults.map((r) => r.clusterAndMapMs));
const roundedPeakRssMB = Number(peakRssMB.toFixed(2));

const budgets = [
  { metric: '50000行批量导入', budget: '< 60000 ms', actualMax: `${maxImport} ms`, status: maxImport < 60000 ? 'PASS' : 'FAIL' },
  { metric: '常规索引筛选 P95', budget: '<= 300 ms', actualMax: `${maxFilterP95} ms`, status: maxFilterP95 <= 300 ? 'PASS' : 'FAIL' },
  { metric: '分页查询 P95', budget: '<= 200 ms', actualMax: `${maxPageP95} ms`, status: maxPageP95 <= 200 ? 'PASS' : 'FAIL' },
  { metric: '50000行 CSV 导出', budget: '< 30000 ms', actualMax: `${maxCsv} ms`, status: maxCsv < 30000 ? 'PASS' : 'FAIL' },
  { metric: '完整离线聚类与映射', budget: '< 300000 ms', actualMax: `${maxCluster} ms`, status: maxCluster < 300000 ? 'PASS' : 'FAIL' },
  { metric: '峰值内存 RSS', budget: '<= 1024 MB', actualMax: `${roundedPeakRssMB} MB`, status: roundedPeakRssMB <= 1024 ? 'PASS' : 'FAIL' },
  { metric: '重复导入幂等（新增=0）', budget: '0', actualMax: String(Math.max(...roundResults.map((r) => r.dupReimportInserted))), status: roundResults.every((r) => r.dupReimportInserted === 0) ? 'PASS' : 'FAIL' },
];

const report = {
  executedAt: new Date().toISOString().slice(0, 10),
  isolationNote: '合成样本在独立临时库运行并在结束后立即清除，未进入公开页面、正式词库或 Pagefind 索引。',
  hardwareAndEnv: {
    os: `${os.platform()} ${os.release()} (${os.arch()})`,
    cpu: os.cpus()[0]?.model || 'unknown',
    cores: os.cpus().length,
    totalRamGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    nodeVersion: process.version,
    sqliteVersion,
  },
  rowCountPerRound: TARGET_ROWS,
  rounds: ROUNDS,
  seedBase: SEED_BASE,
  peakRssMB: roundedPeakRssMB,
  roundResults,
  budgets,
  overallStatus: budgets.every((b) => b.status === 'PASS') ? 'PASS' : 'FAIL',
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/KEYWORD-BENCHMARK-50000.json', JSON.stringify(report, null, 2));
console.log('[keywords:benchmark] Overall:', report.overallStatus, '| PeakRSS:', roundedPeakRssMB, 'MB');
for (const b of budgets) console.log(`  ${b.status} — ${b.metric}: ${b.actualMax} (budget ${b.budget})`);
if (report.overallStatus !== 'PASS') process.exit(1);
