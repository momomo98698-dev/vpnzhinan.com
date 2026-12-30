#!/usr/bin/env node
/**
 * Phase 05 — Local SEO/GEO/AEO Keyword Engine Discovery & Seed Importer
 * Imports all 8 seed classes (manual hypotheses clearly labeled, metrics null!),
 * brand entities (prioritizing JC-001 Guangsuyun) from private/imports/brand_db.sqlite,
 * deduplicates idempotently, and exports CSV/JSON for V5.0 adapter compatibility.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { initKeywordDb, normalizeKeyword, classifyIntentAndRoute, createFtsTable } from './lib/keyword-engine.mjs';

const SEED_GROUPS = [
  {
    sourceType: 'manual_seed_core',
    words: ['VPN','VPN指南','VPN推荐','VPN哪个好','VPN怎么选','VPN购买','VPN软件','VPN服务','VPN评测','VPN对比','VPN排名','VPN价格','VPN教程','VPN使用','VPN是什么','VPN工作原理','VPN安全吗','VPN有必要买吗','VPN适合什么人','新手VPN指南'],
  },
  {
    sourceType: 'manual_seed_commercial',
    words: ['好用的VPN','稳定的VPN','便宜VPN','性价比VPN','付费VPN推荐','免费VPN推荐','VPN购买推荐','长期使用VPN','短期使用VPN','个人VPN推荐','家庭VPN推荐','手机VPN推荐','电脑VPN推荐','多设备VPN推荐','机场推荐','机场购买','机场哪个好','机场评测','机场对比','VPN和机场哪个好'],
  },
  {
    sourceType: 'manual_seed_pricing',
    words: ['VPN多少钱','VPN一个月多少钱','VPN一年多少钱','VPN月付','VPN季付','VPN年付','VPN订阅','VPN套餐','VPN优惠','VPN优惠码','VPN续费价格','VPN退款','VPN免费试用','VPN自动续费','VPN取消订阅','VPN一次性购买','机场价格','机场月付','不限时流量套餐','VPN费用计算'],
  },
  {
    sourceType: 'manual_seed_scenario',
    words: ['公共WiFi使用VPN','远程办公VPN','家庭网络VPN','出差VPN','旅行VPN','视频会议VPN','多台设备VPN','手机使用VPN','电脑使用VPN','路由器VPN','Windows VPN','macOS VPN','Android VPN','iPhone VPN','Linux VPN','轻度使用VPN','低频使用VPN','个人网络隐私','跨设备网络使用','企业VPN和个人VPN区别'],
  },
  {
    sourceType: 'manual_seed_tech',
    words: ['VPN协议','VPN客户端','VPN和代理区别','VPN和机场区别','VPN和加速器区别','VPN和专线区别','VPN和Clash区别','VPN分流','全局代理','系统代理','TUN模式','DNS解析','IP地址','IPv6','WireGuard','OpenVPN','SOCKS5','HTTP代理','VPN连接失败','VPN速度慢','VPN延迟','VPN丢包','VPN断线保护','VPN无日志','VPN隐私政策','VPN安全审计'],
  },
  {
    sourceType: 'manual_seed_qa',
    words: ['我真的需要VPN吗','普通人有没有必要购买VPN','VPN和机场应该选择哪个','VPN和代理软件是一回事吗','免费VPN和付费VPN有什么区别','购买VPN之前需要注意什么','VPN月付还是年付划算','一年只使用几次VPN怎么买','VPN可以同时连接几台设备','手机和电脑能共用一个VPN吗','为什么VPN连接后速度会变慢','VPN能保护哪些网络数据','VPN可以完全匿名吗','VPN无日志声明可信吗','如何判断VPN服务商是否可靠','VPN免费试用会自动扣费吗','VPN退款条件怎么看','VPN套餐价格应该如何比较','VPN客户端和VPN服务有什么区别','如何选择适合自己的VPN类型'],
  },
];

fs.mkdirSync('private/keywords', { recursive: true });
fs.mkdirSync('reports', { recursive: true });

const dbPath = 'private/keywords/keyword_engine.sqlite';
const db = initKeywordDb(dbPath);
createFtsTable(db);

const now = new Date().toISOString().slice(0, 10);
const upsert = db.prepare(`
  INSERT INTO keywords (
    keywordId, rawKeyword, normalizedKeyword, sourceType, sourceId, evidenceId,
    market, language, device, intent, audience, entityId, journeyStage, clusterId,
    siteId, ownerDomain, primaryURL, pageType, depthLevel, priority,
    commercialReason, evidenceLevel, originalContribution, contentGap, reviewCondition,
    crossSiteConflict, searchVolume, CPC, KD, impressions, clicks, averagePosition, conversion, updatedAt
  ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,NULL,NULL,NULL,NULL,NULL,NULL,?)
  ON CONFLICT(normalizedKeyword) DO UPDATE SET
    sourceId = COALESCE(keywords.sourceId, excluded.sourceId),
    evidenceId = COALESCE(keywords.evidenceId, excluded.evidenceId),
    updatedAt = excluded.updatedAt
`);

const records = [];
for (const group of SEED_GROUPS) {
  for (const raw of group.words) {
    records.push({ raw, sourceType: group.sourceType, sourceId: 'SEED-V1.1', entityId: null, evidenceLevel: 'candidate_hypothesis' });
  }
}

// Class 7: Brand entity seeds from private/imports/brand_db.sqlite (JC-001 prioritized)
if (fs.existsSync('private/imports/brand_db.sqlite')) {
  const bdb = new DatabaseSync('private/imports/brand_db.sqlite', { readOnly: true });
  const brands = bdb.prepare('SELECT brandId, name, promoEnabled FROM brands ORDER BY brandId').all();
  for (const b of brands) {
    const base = b.name.replace(/[（(].*[)）]/g, '').trim();
    records.push({ raw: `${base} 套餐价格`, sourceType: 'brand_entity_db', sourceId: 'DB-V4.1.1', entityId: b.brandId, evidenceLevel: 'owner_snapshot_entity' });
    records.push({ raw: `${base} 评测`, sourceType: 'brand_entity_db', sourceId: 'DB-V4.1.1', entityId: b.brandId, evidenceLevel: 'owner_snapshot_entity' });
    if (b.brandId === 'JC-001') {
      for (const extra of ['光速云', '光速云 轻量B版', '光速云 永久C套餐', '光速云 极速A版', '光速云 优惠码 AMM', '光速云 退款政策', '光速云 客户端']) {
        records.push({ raw: extra, sourceType: 'brand_entity_priority', sourceId: 'DB-V4.1.1', entityId: 'JC-001', evidenceLevel: 'owner_snapshot_entity' });
      }
    }
  }
  bdb.close();
}

// Class 8: Dynamic growth placeholders (explicitly marked as template/candidate — zero fake GSC clicks)
for (const dyn of ['VPN推荐 繁体', '香港 VPN 推薦', '新加坡 VPN 推荐', '台湾 VPN 比較']) {
  records.push({ raw: dyn, sourceType: 'dynamic_growth_candidate', sourceId: 'MARKET-P1-HYPOTHESIS', entityId: null, evidenceLevel: 'candidate_hypothesis' });
}

let inserted = 0;
db.exec('BEGIN');
for (const rec of records) {
  const norm = normalizeKeyword(rec.raw);
  if (!norm) continue;
  const kwId = 'KW-' + crypto.createHash('sha1').update(norm).digest('hex').slice(0, 12).toUpperCase();
  const route = classifyIntentAndRoute(norm);
  const market = /繁体|香港/.test(norm) ? 'zh-HK/TW' : /新加坡/.test(norm) ? 'zh-SG' : /台湾/.test(norm) ? 'zh-TW' : 'zh-CN/global';
  const lang = /推薦|比較|繁体/.test(norm) ? 'zh-Hant' : 'zh-Hans';
  const primaryURL = rec.entityId === 'JC-001' ? '/brands/guangsuyun/' : rec.entityId ? '/brands/' : route.primaryURL;
  const clusterId = rec.entityId ? `CL-BRAND-${rec.entityId}` : route.clusterId;

  const info = upsert.run(
    kwId, rec.raw, norm, rec.sourceType, rec.sourceId,
    rec.entityId ? `EV-DB-${rec.entityId}` : null,
    market, lang, 'desktop/mobile', route.intent, 'chinese_users_undecided',
    rec.entityId, route.journeyStage, clusterId, 'site-vpnzhinan-com', 'vpnzhinan.com',
    primaryURL, rec.entityId === 'JC-001' ? 'brand_profile' : route.pageType,
    route.depthLevel, rec.entityId === 'JC-001' ? 'P0' : route.priority,
    'independent_user_task_first', rec.evidenceLevel,
    'demand_check_and_cost_recalc', 'needs_market_serp_evidence', 'manual_review_before_publish',
    0, now
  );
  if (info.changes > 0) inserted++;
}
db.exec('DELETE FROM keywords_fts; INSERT INTO keywords_fts(keywordId, rawKeyword, normalizedKeyword) SELECT keywordId, rawKeyword, normalizedKeyword FROM keywords;');
db.exec('COMMIT');

const total = db.prepare('SELECT COUNT(*) AS c FROM keywords').get().c;
const allRows = db.prepare('SELECT * FROM keywords ORDER BY priority, clusterId, keywordId').all();
db.close();

fs.writeFileSync('private/keywords/keyword-master.json', JSON.stringify({ engineVersion: '1.1.0-local-adapter', externalV5Status: 'MISSING_LOCAL_ADAPTER_ACTIVE', total, rows: allRows }, null, 2));
fs.writeFileSync('reports/KEYWORD-MASTER-SUMMARY.json', JSON.stringify({
  updatedAt: now,
  adapterNote: '外部关键词引擎 V5.0 未提供，已启用兼容 SQLite 本地模块（支持 CSV/JSON 导入导出）。',
  totalCandidateKeywords: total,
  confirmedDemandCount: 0,
  metricsNullNotice: 'searchVolume/CPC/KD/impressions/clicks/conversion 均为 null（无授权 GSC/Bing 数据）。',
  bySource: allRows.reduce((m, r) => ((m[r.sourceType] = (m[r.sourceType] || 0) + 1), m), {}),
}, null, 2));

console.log(`[keywords:discover] Done. Input=${records.length}, UniqueTotal=${total}, UpsertChanges=${inserted}`);
