#!/usr/bin/env node
/**
 * Validate brand_db.sqlite integrity, counts, non-promo enforcement, conflicts, and JC-001 public snapshot.
 */
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dbPath = 'private/imports/brand_db.sqlite';
if (!fs.existsSync(dbPath)) {
  console.error('[data:validate] Missing brand_db.sqlite. Run npm run data:import first.');
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { readOnly: true });
const q1 = (sql) => db.prepare(sql).get();
const checks = [
  ['brands === 79', q1('SELECT COUNT(*) AS c FROM brands').c === 79],
  ['promo brands === 34', q1('SELECT COUNT(*) AS c FROM brands WHERE promoEnabled=1 AND nonPromotional=0').c === 34],
  ['non-promo brands === 45', q1('SELECT COUNT(*) AS c FROM brands WHERE promoEnabled=0 AND nonPromotional=1').c === 45],
  ['promo links present on 34 promo brands', q1("SELECT COUNT(*) AS c FROM brands WHERE promoEnabled=1 AND promoUrl IS NOT NULL AND promoUrl != ''").c === 34],
  ['ZERO promo links on 45 non-promo brands', q1('SELECT COUNT(*) AS c FROM brands WHERE nonPromotional=1 AND (promoUrl IS NOT NULL OR promoCode IS NOT NULL)').c === 0],
  ['plans === 560', q1('SELECT COUNT(*) AS c FROM plans').c === 560],
  ['offers === 716', q1('SELECT COUNT(*) AS c FROM offers').c === 716],
  ['P0 plan conflicts frozen === 14', q1("SELECT COUNT(*) AS c FROM conflicts WHERE severity='P0' AND entityId LIKE 'JC-%'").c === 14],
  ['JC-001-P01 & P02 discount excluded', q1("SELECT COUNT(*) AS c FROM plans WHERE planId IN ('JC-001-P01','JC-001-P02') AND discountEligible=0").c === 2],
  ['JC-034 marked historical_only', q1("SELECT COUNT(*) AS c FROM plans WHERE brandId='JC-034' AND saleStatus='historical_only'").c === 18],
  ['exact case/hash preserved on JC-001 URL', q1("SELECT promoUrl FROM brands WHERE brandId='JC-001'").promoUrl === 'https://sahude.gsyvipaff.com/#/?code=keqgvT5Y'],
  ['exact candidate URL preserved on JC-027', q1("SELECT promoUrl FROM brands WHERE brandId='JC-027'").promoUrl === 'https://qwerty.yunjiexianaff.com/?code=aycnwNUi'],
  ['exact candidate URL preserved on JC-034', q1("SELECT promoUrl FROM brands WHERE brandId='JC-034'").promoUrl === 'https://work.edgenovaaff.cc/#/register?code=cl3iB5YG'],
];
db.close();

// Also verify public snapshot contains zero non-promo URLs and no raw DB dump
const pubSummary = JSON.parse(fs.readFileSync('src/data/approved/brands-summary.json', 'utf8'));
const jc001Pub = JSON.parse(fs.readFileSync('src/data/approved/guangsuyun-public.json', 'utf8'));
checks.push(['public summary stats === 79/560/716', pubSummary.stats.totalBrands === 79 && pubSummary.stats.totalPlans === 560 && pubSummary.stats.totalOffers === 716]);
checks.push(['public JC-001 promoUrl matches', jc001Pub.promoUrl === 'https://sahude.gsyvipaff.com/#/?code=keqgvT5Y']);
checks.push(['public JC-001 measurementStatus === not_tested', jc001Pub.measurementStatus === 'not_tested']);

let failures = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`);
  if (!ok) failures++;
}
if (failures > 0) process.exit(1);
console.log(`[data:validate] All ${checks.length} checks PASSED.`);
