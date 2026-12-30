#!/usr/bin/env node
/**
 * Generate structured data audit report in reports/DATA-AUDIT-SUMMARY.json (no absolute paths).
 */
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('private/imports/brand_db.sqlite', { readOnly: true });
const summary = {
  generatedAt: new Date().toISOString().slice(0, 10),
  verificationStatus: 'approved',
  verificationSource: 'project_owner',
  confirmedOn: '2026-12-27',
  measurementStatus: 'not_tested',
  counts: {
    brands: db.prepare('SELECT COUNT(*) AS c FROM brands').get().c,
    promoBrands: db.prepare('SELECT COUNT(*) AS c FROM brands WHERE promoEnabled=1').get().c,
    nonPromoBrands: db.prepare('SELECT COUNT(*) AS c FROM brands WHERE nonPromotional=1').get().c,
    plans: db.prepare('SELECT COUNT(*) AS c FROM plans').get().c,
    offers: db.prepare('SELECT COUNT(*) AS c FROM offers').get().c,
    p0FrozenPlanConflicts: db.prepare("SELECT COUNT(*) AS c FROM conflicts WHERE severity='P0' AND entityId LIKE 'JC-%'").get().c,
    totalConflictNotes: db.prepare('SELECT COUNT(*) AS c FROM conflicts').get().c,
    importRuns: db.prepare('SELECT COUNT(*) AS c FROM import_runs').get().c,
  },
  currencyBreakdownOffers: db.prepare('SELECT currency, COUNT(*) AS c FROM offers GROUP BY currency ORDER BY c DESC').all(),
  billingPeriodBreakdownOffers: db.prepare('SELECT billingPeriod, COUNT(*) AS c FROM offers GROUP BY billingPeriod ORDER BY c DESC').all(),
  nullFieldsNotice: '独立测速数据、退款实核条件、实时库存及历史连续价格序列均为空/未测试。',
};
db.close();

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/DATA-AUDIT-SUMMARY.json', JSON.stringify(summary, null, 2));
console.log('[data:audit] Wrote reports/DATA-AUDIT-SUMMARY.json:', JSON.stringify(summary.counts));
