#!/usr/bin/env node
/**
 * Cluster keywords by task/intent, emit TOPIC-CLUSTERS & CONTENT-GAP-REPORT & KEYWORD-AUDIT.
 */
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('private/keywords/keyword_engine.sqlite', { readOnly: true });
const clusters = db.prepare(`
  SELECT clusterId, primaryURL, intent, priority, depthLevel, COUNT(*) AS keywordCount,
         SUM(CASE WHEN evidenceLevel='owner_snapshot_entity' THEN 1 ELSE 0 END) AS entitySeeds,
         SUM(CASE WHEN evidenceLevel='candidate_hypothesis' THEN 1 ELSE 0 END) AS hypotheses
  FROM keywords
  GROUP BY clusterId, primaryURL, intent, priority, depthLevel
  ORDER BY priority, keywordCount DESC
`).all();

const total = db.prepare('SELECT COUNT(*) AS c FROM keywords').get().c;
const covered = db.prepare("SELECT COUNT(*) AS c FROM keywords WHERE primaryURL IS NOT NULL AND primaryURL != ''").get().c;
const conflicts = db.prepare('SELECT COUNT(*) AS c FROM keywords WHERE crossSiteConflict=1').get().c;
const exposed = db.prepare('SELECT COUNT(*) AS c FROM keywords WHERE impressions IS NOT NULL AND impressions > 0').get().c;
const clicked = db.prepare('SELECT COUNT(*) AS c FROM keywords WHERE clicks IS NOT NULL AND clicks > 0').get().c;
db.close();

fs.writeFileSync('reports/TOPIC-CLUSTERS.json', JSON.stringify({ updatedAt: '2026-12-30', clusterCount: clusters.length, clusters }, null, 2));
fs.writeFileSync('reports/CONTENT-GAP-REPORT.json', JSON.stringify({
  updatedAt: '2026-12-30',
  gaps: [
    { gapId: 'GAP-01', area: '分市场 Top10 SERP（Bing 大陆 / Google 港新台）', status: 'BLOCKED', action: '待获得允许的授权导出或人工快照后补证' },
    { gapId: 'GAP-02', area: '繁体中文（台湾）独立内容与术语对照', status: 'NOT_RUN', action: '按 P1 独立立项，避免机翻混淆简繁' },
    { gapId: 'GAP-03', area: '78 家非公开品牌独立核验条款与退款条件', status: 'BLOCKED', action: '未获证据前继续隔离，不机械生成薄页' },
    { gapId: 'GAP-04', area: '多地区晚高峰独立性能实测', status: 'BLOCKED', action: '无自有授权测试环境，不伪造延迟与速度' },
    { gapId: 'GAP-05', area: '跨站 8 个站点正文查重', status: 'NOT_RUN', action: '待获得授权正文导出后执行段落哈希与 TF-IDF 检查' },
  ],
}, null, 2));

fs.writeFileSync('reports/KEYWORD-AUDIT.json', JSON.stringify({
  updatedAt: '2026-12-30',
  candidateKeywords: total,
  verifiedDemandKeywords: 0,
  mappedToPrimaryUrl: covered,
  impressionKeywords: exposed,
  clickKeywords: clicked,
  crossSiteConflictsFlagged: conflicts,
  crossSiteTextAudit: 'NOT_RUN',
  clusterCount: clusters.length,
}, null, 2));

console.log(`[keywords:cluster/audit] Total=${total}, Clusters=${clusters.length}, Mapped=${covered}, Impressions=${exposed}, Clicks=${clicked}`);
