#!/usr/bin/env node
/**
 * Phase 04 — Brand Database Importer (Idempotent, SQLite + JSON + Approved Public Snapshot)
 *
 * Reads SOURCE_DB_PATH (default: ../机场品牌信息/通用机场品牌数据库_V4.1.1_项目方核实通过版.txt)
 * Reconciles:
 *   - 79 brands (JC-001..JC-079)
 *   - 560 plans (267 promo, 293 non-promo)
 *   - 716 offer branches (Section 05B)
 *   - 34 promo links (JC-001..JC-034, preserving exact case/params/encoding/hash)
 *   - 45 non-promotional brands (JC-035..JC-079, 0 links, nonPromotional=true)
 *   - 14 P0 double-value/conflict plans from Section 10
 *
 * Exports:
 *   - private/imports/brand_db.sqlite
 *   - private/imports/brands.json, plans.json, offers.json, conflicts.json, promo-links.json
 *   - src/data/approved/guangsuyun-public.json (ONLY JC-001 approved public profile)
 *   - src/data/approved/brands-summary.json (aggregate counts only, NO non-promo links, NO raw TXT)
 *
 * Supports: --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const isDryRun = process.argv.includes('--dry-run');
const sourcePath =
  process.env.SOURCE_DB_PATH ||
  path.resolve('../机场品牌信息/通用机场品牌数据库_V4.1.1_项目方核实通过版.txt');

if (!fs.existsSync(sourcePath)) {
  console.error(`[data:import] Source file not found: ${path.basename(sourcePath)}`);
  process.exit(1);
}

const rawBytes = fs.readFileSync(sourcePath);
const sourceSha256 = crypto.createHash('sha256').update(rawBytes).digest('hex');
const text = rawBytes.toString('utf8');
const lines = text.split(/\r?\n/);

// 1. Parse top config
const config = {
  verificationStatus: 'approved',
  verificationSource: 'project_owner',
  confirmedOn: '2026-12-27',
  sourceSha256,
  importedAt: new Date().toISOString().slice(0, 10),
};
for (const line of lines.slice(0, 20)) {
  const m = line.match(/^(verificationStatus|verificationSource|confirmedOn)=(.+)$/);
  if (m) config[m[1]] = m[2].trim();
}

// Find section boundaries
const secIdx = {};
for (let i = 0; i < lines.length; i++) {
  const l = lines[i];
  if (/^(02｜总索引|03｜|04｜|05｜套餐和报价映射|05A｜|05B｜|10｜冲突与复核队列|11｜商业政策与私有链接|13｜上传原件完整备份)/.test(l)) {
    const key = l.slice(0, 3);
    if (secIdx[key] === undefined) secIdx[key] = i;
  }
}

// 2. Parse Section 02 Index (79 brands)
const brands = [];
const brandsById = new Map();
for (let i = (secIdx['02｜'] ?? 0) + 2; i < (secIdx['03｜'] ?? lines.length); i++) {
  const l = lines[i].trim();
  if (!l.startsWith('JC-')) continue;
  const parts = l.split('｜');
  if (parts.length < 6) continue;
  const brandId = parts[0].trim();
  const num = Number(brandId.slice(3));
  const promoEnabled = num >= 1 && num <= 34;
  const nonPromotional = num >= 35 && num <= 79;
  const rec = {
    brandId,
    name: parts[1].trim(),
    aliases: [],
    serviceType: 'airport_proxy_subscription',
    commercialLabel: parts[2].trim(),
    rawPlanCountExpected: Number(parts[3].trim()) || 0,
    candidatePath: parts[4].trim(),
    researchFocus: parts[5].trim(),
    source: 'V4.1.1_owner_approved_db',
    verificationStatus: config.verificationStatus,
    verificationSource: config.verificationSource,
    confirmedOn: config.confirmedOn,
    promoEnabled,
    nonPromotional,
    publicPermission: brandId === 'JC-001' ? 'public_profile_approved' : 'private_staged',
    reviewDate: config.confirmedOn,
    foundingYear: null,
    summary: '',
    promoUrl: null,
    promoUrlFieldType: null,
    promoCode: null,
    blockSha256: null,
    evidenceIds: [`EV-DB-${brandId}`],
    notes: [],
  };
  brands.push(rec);
  brandsById.set(brandId, rec);
}

// 3. Parse Section 05A (560 plans)
const plans = [];
const plansById = new Map();
for (let i = (secIdx['05A'] ?? 0) + 1; i < (secIdx['05B'] ?? lines.length); i++) {
  const l = lines[i].trim();
  const m = l.match(/^(JC-\d{3}-P\d{2})｜(.*)$/);
  if (!m) continue;
  const parts = l.split('｜');
  const planId = parts[0].trim();
  const brandId = planId.slice(0, 6);
  const rawName = (parts[1] || '').trim();
  const rawPricePeriod = (parts[2] || '').trim();
  const rawTraffic = (parts[3] || '').trim();
  const statusTag = (parts[4] || '').trim();
  const expectedOffers = Number((parts[5] || '0').trim()) || 0;
  const hasConflict = statusTag.includes('双值') || expectedOffers === 0;
  const isCustom = statusTag.includes('定制/展示');
  const hasPromoTag = statusTag.includes('促销条件');

  const plan = {
    planId,
    brandId,
    rawName,
    rawPricePeriod,
    rawTraffic,
    statusTag,
    expectedOffers,
    hasConflict,
    isCustom,
    hasPromoTag,
    currency: null,
    firstPayment: null,
    minimumPeriod: null,
    actualMonthlyPrice: null,
    monthlyEquivalent: null,
    renewal: null,
    promotion: hasPromoTag ? 'promo_conditions_apply' : null,
    validFrom: null,
    validUntil: null,
    trafficAllowance: rawTraffic,
    resetPolicy: rawTraffic.includes('30天')
      ? 'purchase_date_30_days'
      : rawTraffic.includes('每月') || rawTraffic.includes('/月')
      ? 'monthly_reset_verify'
      : rawTraffic.includes('不限时') || rawTraffic.includes('共 ')
      ? 'onetime_pool'
      : null,
    rollover: null,
    multiplier: null,
    expiry: rawTraffic.includes('不限时') || rawTraffic.includes('永久') ? 'vendor_claimed_no_expiry' : null,
    deviceLimit: null,
    concurrency: null,
    saleStatus: brandId === 'JC-034' ? 'historical_only' : 'owner_snapshot_verify_checkout',
    observedAt: config.confirmedOn,
    sourceId: `EV-DB-${planId}`,
    discountEligible: !(brandId === 'JC-001' && (planId === 'JC-001-P01' || planId === 'JC-001-P02')),
  };
  plans.push(plan);
  plansById.set(planId, plan);
}

// 4. Parse Section 05B (716 offer branches)
const offers = [];
for (let i = (secIdx['05B'] ?? 0) + 1; i < (secIdx['10｜'] ?? lines.length); i++) {
  const l = lines[i].trim();
  const m = l.match(/^(JC-\d{3}-P\d{2}-O\d{2})｜(.*)$/);
  if (!m) continue;
  const parts = l.split('｜');
  const offerId = parts[0].trim();
  const planId = offerId.slice(0, 10);
  const brandId = offerId.slice(0, 6);
  const currency = (parts[1] || '').trim();
  const listedAmount = Number((parts[2] || '').trim());
  const billingPeriod = (parts[3] || '').trim();
  const monthlyEqRaw = (parts[4] || '').trim();
  const monthlyEquivalent = monthlyEqRaw === '—' ? null : Number(monthlyEqRaw);
  const statusTag = (parts[5] || '').trim();

  const offer = {
    offerId,
    planId,
    brandId,
    currency: currency === '元' ? 'CNY' : currency === '美元' ? 'USD' : currency,
    currencyRaw: currency,
    listedAmount: Number.isFinite(listedAmount) ? listedAmount : null,
    billingPeriod,
    monthlyEquivalent: Number.isFinite(monthlyEquivalent) ? monthlyEquivalent : null,
    monthlyPayableEligible: billingPeriod === '月',
    statusTag,
  };
  offers.push(offer);

  const plan = plansById.get(planId);
  if (plan && plan.firstPayment === null && offer.listedAmount !== null) {
    plan.currency = offer.currency;
    plan.firstPayment = offer.listedAmount;
    plan.minimumPeriod = billingPeriod;
    plan.monthlyEquivalent = offer.monthlyEquivalent;
    if (billingPeriod === '月') plan.actualMonthlyPrice = offer.listedAmount;
  }
}

// 5. Parse Section 10 Conflicts
const conflicts = [];
for (let i = (secIdx['10｜'] ?? 0) + 1; i < (secIdx['11｜'] ?? lines.length); i++) {
  const l = lines[i].trim();
  if (/^JC-\d{3}-P\d{2}｜/.test(l)) {
    const parts = l.split('｜');
    conflicts.push({
      conflictId: `CF-${parts[0].trim()}`,
      severity: 'P0',
      entityId: parts[0].trim(),
      brandId: parts[0].trim().slice(0, 6),
      summary: `${parts[1] || ''}｜${parts[2] || ''}｜${parts[3] || ''}`,
      action: 'freeze_price_and_disable_auto_sort',
      status: 'frozen_needs_checkout_check',
    });
  } else if (/^P[01] /.test(l)) {
    conflicts.push({
      conflictId: `CF-NOTE-${conflicts.length + 1}`,
      severity: l.slice(0, 2),
      entityId: 'MULTI',
      brandId: null,
      summary: l.slice(3).trim(),
      action: 'manual_review_note',
      status: 'open',
    });
  }
}

// 6. Parse Section 13 Raw Brand Blocks for exact verbatim promo links & metadata
const sec13Start = (secIdx['13｜'] ?? lines.length) + 1;
const blockStarts = [];
for (let i = sec13Start; i < lines.length; i++) {
  const m = lines[i].trim().match(/^【(JC-\d{3})】(.+)$/);
  if (m) blockStarts.push({ brandId: m[1], rawName: m[2].trim(), startLine: i });
}

const promoLinks = [];
let jc001RawBlock = '';

for (let idx = 0; idx < blockStarts.length; idx++) {
  const { brandId, startLine } = blockStarts[idx];
  const endLine = idx + 1 < blockStarts.length ? blockStarts[idx + 1].startLine : lines.length;
  const blockText = lines.slice(startLine, endLine).join('\n');
  const blockHash = crypto.createHash('sha256').update(blockText, 'utf8').digest('hex');

  const brand = brandsById.get(brandId);
  if (!brand) continue;
  brand.blockSha256 = blockHash;

  const yearMatch = blockText.match(/^运营年份（资料记载）：(.+)$/m);
  if (yearMatch) brand.foundingYear = yearMatch[1].trim();

  const aliasMatch = blockText.match(/^品牌标识：(.+)$/m);
  if (aliasMatch) brand.aliases = [aliasMatch[1].trim()];

  const introMatch = blockText.match(/〔品牌简介〕\n([^\n]+)/);
  if (introMatch) brand.summary = introMatch[1].trim();

  const promoCodeMatch = blockText.match(/^优惠码或邀请码：(.+)$/m);
  const linkMatch = blockText.match(/^(推广注册链接（候选）|推广注册链接)：(.+)$/m);

  // Enforce commercial policy: JC-001..034 only! NEVER import promo links for JC-035..079!
  if (brand.promoEnabled && linkMatch) {
    const fieldType = linkMatch[1].trim();
    // Preserve exact verbatim URL (case, params, encoding, # fragment)
    const exactUrl = linkMatch[2].replace(/\r$/, '').trim();
    brand.promoUrl = exactUrl;
    brand.promoUrlFieldType = fieldType;
    brand.promoCode = promoCodeMatch ? promoCodeMatch[1].trim() : null;
    promoLinks.push({
      brandId,
      name: brand.name,
      fieldType,
      url: exactUrl,
      promoCode: brand.promoCode,
      verificationStatus: config.verificationStatus,
      confirmedOn: config.confirmedOn,
      disclosureRequired: '含推广链接，通过链接注册可能为本站带来佣金',
      relAttr: 'nofollow sponsored noopener',
    });
  } else if (brand.nonPromotional && linkMatch) {
    throw new Error(`Policy violation: non-promotional brand ${brandId} contained a promo link!`);
  }

  if (brandId === 'JC-001') {
    jc001RawBlock = blockText;
  }
}

// Sanity & Reconciliation checks
const stats = {
  totalBrands: brands.length,
  promoBrands: brands.filter((b) => b.promoEnabled).length,
  nonPromoBrands: brands.filter((b) => b.nonPromotional).length,
  totalPlans: plans.length,
  promoPlans: plans.filter((p) => Number(p.brandId.slice(3)) <= 34).length,
  nonPromoPlans: plans.filter((p) => Number(p.brandId.slice(3)) >= 35).length,
  totalOffers: offers.length,
  promoLinksCount: promoLinks.length,
  nonPromoLinksCount: brands.filter((b) => b.nonPromotional && b.promoUrl).length,
  p0PlanConflicts: conflicts.filter((c) => c.severity === 'P0' && c.entityId.startsWith('JC-')).length,
  rawBlocksParsed: blockStarts.length,
};

console.log('[data:import] Reconciliation:', JSON.stringify(stats, null, 2));

const assertions = [
  ['totalBrands === 79', stats.totalBrands === 79],
  ['promoBrands === 34', stats.promoBrands === 34],
  ['nonPromoBrands === 45', stats.nonPromoBrands === 45],
  ['totalPlans === 560', stats.totalPlans === 560],
  ['promoPlans === 267', stats.promoPlans === 267],
  ['nonPromoPlans === 293', stats.nonPromoPlans === 293],
  ['totalOffers === 716', stats.totalOffers === 716],
  ['promoLinksCount === 34', stats.promoLinksCount === 34],
  ['nonPromoLinksCount === 0', stats.nonPromoLinksCount === 0],
  ['p0PlanConflicts === 14', stats.p0PlanConflicts === 14],
];
const failed = assertions.filter(([, ok]) => !ok);
if (failed.length) {
  console.error('[data:import] Reconciliation FAILED:', failed);
  process.exit(1);
}

if (isDryRun) {
  console.log('[data:import] --dry-run passed. No files written.');
  process.exit(0);
}

// 7. Write private SQLite (idempotent upsert)
fs.mkdirSync('private/imports', { recursive: true });
fs.mkdirSync('src/data/approved', { recursive: true });

const dbPath = 'private/imports/brand_db.sqlite';
const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS import_runs (
    runId INTEGER PRIMARY KEY AUTOINCREMENT,
    sourceSha256 TEXT NOT NULL,
    importedAt TEXT NOT NULL,
    totalBrands INTEGER NOT NULL,
    totalPlans INTEGER NOT NULL,
    totalOffers INTEGER NOT NULL,
    promoLinks INTEGER NOT NULL,
    status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS brands (
    brandId TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    aliasesJson TEXT,
    serviceType TEXT NOT NULL,
    candidatePath TEXT,
    researchFocus TEXT,
    foundingYear TEXT,
    summary TEXT,
    verificationStatus TEXT NOT NULL,
    verificationSource TEXT NOT NULL,
    confirmedOn TEXT NOT NULL,
    promoEnabled INTEGER NOT NULL,
    nonPromotional INTEGER NOT NULL,
    promoUrl TEXT,
    promoUrlFieldType TEXT,
    promoCode TEXT,
    publicPermission TEXT NOT NULL,
    blockSha256 TEXT,
    reviewDate TEXT
  );
  CREATE TABLE IF NOT EXISTS plans (
    planId TEXT PRIMARY KEY,
    brandId TEXT NOT NULL REFERENCES brands(brandId),
    rawName TEXT NOT NULL,
    rawPricePeriod TEXT,
    rawTraffic TEXT,
    currency TEXT,
    firstPayment REAL,
    minimumPeriod TEXT,
    actualMonthlyPrice REAL,
    monthlyEquivalent REAL,
    statusTag TEXT,
    expectedOffers INTEGER,
    hasConflict INTEGER NOT NULL,
    isCustom INTEGER NOT NULL,
    hasPromoTag INTEGER NOT NULL,
    resetPolicy TEXT,
    expiry TEXT,
    discountEligible INTEGER NOT NULL,
    saleStatus TEXT,
    observedAt TEXT,
    sourceId TEXT
  );
  CREATE TABLE IF NOT EXISTS offers (
    offerId TEXT PRIMARY KEY,
    planId TEXT NOT NULL REFERENCES plans(planId),
    brandId TEXT NOT NULL REFERENCES brands(brandId),
    currency TEXT,
    listedAmount REAL,
    billingPeriod TEXT,
    monthlyEquivalent REAL,
    monthlyPayableEligible INTEGER NOT NULL,
    statusTag TEXT
  );
  CREATE TABLE IF NOT EXISTS conflicts (
    conflictId TEXT PRIMARY KEY,
    severity TEXT NOT NULL,
    entityId TEXT NOT NULL,
    brandId TEXT,
    summary TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL
  );
`);

const upsertBrand = db.prepare(`
  INSERT INTO brands (brandId,name,aliasesJson,serviceType,candidatePath,researchFocus,foundingYear,summary,
    verificationStatus,verificationSource,confirmedOn,promoEnabled,nonPromotional,promoUrl,promoUrlFieldType,
    promoCode,publicPermission,blockSha256,reviewDate)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(brandId) DO UPDATE SET
    name=excluded.name, aliasesJson=excluded.aliasesJson, candidatePath=excluded.candidatePath,
    researchFocus=excluded.researchFocus, foundingYear=excluded.foundingYear, summary=excluded.summary,
    verificationStatus=excluded.verificationStatus, verificationSource=excluded.verificationSource,
    confirmedOn=excluded.confirmedOn, promoEnabled=excluded.promoEnabled, nonPromotional=excluded.nonPromotional,
    promoUrl=excluded.promoUrl, promoUrlFieldType=excluded.promoUrlFieldType, promoCode=excluded.promoCode,
    publicPermission=excluded.publicPermission, blockSha256=excluded.blockSha256, reviewDate=excluded.reviewDate
`);

const upsertPlan = db.prepare(`
  INSERT INTO plans (planId,brandId,rawName,rawPricePeriod,rawTraffic,currency,firstPayment,minimumPeriod,
    actualMonthlyPrice,monthlyEquivalent,statusTag,expectedOffers,hasConflict,isCustom,hasPromoTag,
    resetPolicy,expiry,discountEligible,saleStatus,observedAt,sourceId)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(planId) DO UPDATE SET
    rawName=excluded.rawName, rawPricePeriod=excluded.rawPricePeriod, rawTraffic=excluded.rawTraffic,
    currency=excluded.currency, firstPayment=excluded.firstPayment, minimumPeriod=excluded.minimumPeriod,
    actualMonthlyPrice=excluded.actualMonthlyPrice, monthlyEquivalent=excluded.monthlyEquivalent,
    statusTag=excluded.statusTag, expectedOffers=excluded.expectedOffers, hasConflict=excluded.hasConflict,
    isCustom=excluded.isCustom, hasPromoTag=excluded.hasPromoTag, resetPolicy=excluded.resetPolicy,
    expiry=excluded.expiry, discountEligible=excluded.discountEligible, saleStatus=excluded.saleStatus,
    observedAt=excluded.observedAt, sourceId=excluded.sourceId
`);

const upsertOffer = db.prepare(`
  INSERT INTO offers (offerId,planId,brandId,currency,listedAmount,billingPeriod,monthlyEquivalent,monthlyPayableEligible,statusTag)
  VALUES (?,?,?,?,?,?,?,?,?)
  ON CONFLICT(offerId) DO UPDATE SET
    currency=excluded.currency, listedAmount=excluded.listedAmount, billingPeriod=excluded.billingPeriod,
    monthlyEquivalent=excluded.monthlyEquivalent, monthlyPayableEligible=excluded.monthlyPayableEligible,
    statusTag=excluded.statusTag
`);

const upsertConflict = db.prepare(`
  INSERT INTO conflicts (conflictId,severity,entityId,brandId,summary,action,status)
  VALUES (?,?,?,?,?,?,?)
  ON CONFLICT(conflictId) DO UPDATE SET
    severity=excluded.severity, entityId=excluded.entityId, brandId=excluded.brandId,
    summary=excluded.summary, action=excluded.action, status=excluded.status
`);

db.exec('BEGIN');
try {
  for (const b of brands) {
    upsertBrand.run(
      b.brandId, b.name, JSON.stringify(b.aliases), b.serviceType, b.candidatePath, b.researchFocus,
      b.foundingYear, b.summary, b.verificationStatus, b.verificationSource, b.confirmedOn,
      b.promoEnabled ? 1 : 0, b.nonPromotional ? 1 : 0, b.promoUrl, b.promoUrlFieldType,
      b.promoCode, b.publicPermission, b.blockSha256, b.reviewDate
    );
  }
  for (const p of plans) {
    upsertPlan.run(
      p.planId, p.brandId, p.rawName, p.rawPricePeriod, p.rawTraffic, p.currency, p.firstPayment,
      p.minimumPeriod, p.actualMonthlyPrice, p.monthlyEquivalent, p.statusTag, p.expectedOffers,
      p.hasConflict ? 1 : 0, p.isCustom ? 1 : 0, p.hasPromoTag ? 1 : 0, p.resetPolicy, p.expiry,
      p.discountEligible ? 1 : 0, p.saleStatus, p.observedAt, p.sourceId
    );
  }
  for (const o of offers) {
    upsertOffer.run(
      o.offerId, o.planId, o.brandId, o.currency, o.listedAmount, o.billingPeriod,
      o.monthlyEquivalent, o.monthlyPayableEligible ? 1 : 0, o.statusTag
    );
  }
  for (const c of conflicts) {
    upsertConflict.run(c.conflictId, c.severity, c.entityId, c.brandId, c.summary, c.action, c.status);
  }
  db.prepare(`
    INSERT INTO import_runs (sourceSha256, importedAt, totalBrands, totalPlans, totalOffers, promoLinks, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(sourceSha256, new Date().toISOString(), stats.totalBrands, stats.totalPlans, stats.totalOffers, stats.promoLinksCount, 'PASS');
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}
db.close();

// 8. Private JSON exports (NEVER exposed in public/)
fs.writeFileSync('private/imports/brands.json', JSON.stringify({ config, stats, brands }, null, 2));
fs.writeFileSync('private/imports/plans.json', JSON.stringify({ config, count: plans.length, plans }, null, 2));
fs.writeFileSync('private/imports/offers.json', JSON.stringify({ config, count: offers.length, offers }, null, 2));
fs.writeFileSync('private/imports/conflicts.json', JSON.stringify({ config, count: conflicts.length, conflicts }, null, 2));
fs.writeFileSync('private/imports/promo-links.json', JSON.stringify({ config, count: promoLinks.length, promoLinks }, null, 2));

// 9. Public-safe approved snapshot ONLY (JC-001 Guangsuyun + neutral aggregate stats)
const jc001 = brandsById.get('JC-001');
const jc001Plans = plans.filter((p) => p.brandId === 'JC-001').map((p) => {
  const details = {
    'JC-001-P01': {
      planType: 'onetime',
      allowanceGB: 247,
      billingNote: '一次性付费 247 GB，页面标注永久不过期、随用随停、用完为止，不按周期刷新。',
      lineNote: '全 IEPL，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，不限设备数量（并发公网 IP 与共享规则以条款为准）。',
      promoNote: '特殊套餐不支持优惠打折，不参加长期订阅折扣，不使用 AMM 优惠码。',
      fitNote: '适合偶发出差、临时查资料或备用场景；需核查服务长期持续性与退款条款。',
    },
    'JC-001-P02': {
      planType: 'recurring',
      includedMonths: 12,
      allowanceGB: 69,
      billingNote: '年付 99 元，从购买日起每 30 天刷新 69 GB。折合 8.25 元/月，但未提供该价格的单月购买选项。',
      lineNote: '全 IPLC，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，不限制同时使用的客户端数量。',
      promoNote: '特殊套餐不支持优惠打折，不使用 AMM 优惠码。',
      fitNote: '适合全年稳定使用且每月用量 ≤69 GB 的用户；只用 1–3 个月时实际月成本高于月均折算。',
    },
    'JC-001-P03': {
      planType: 'recurring',
      includedMonths: 1,
      allowanceGB: 168,
      billingNote: '月付 25 元，每 30 天自动刷新 168 GB。支持单月试错。',
      lineNote: '全 IEPL，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，多设备不限量同时在线（列举电脑、手机和路由器）。',
      promoNote: '常规月付档，AMM 优惠码实际适用范围与折扣以结算页为准，本站不预填折扣。',
      fitNote: '适合先单月体验、或单月流量超过 69 GB 的用户。',
    },
    'JC-001-P04': {
      planType: 'recurring',
      includedMonths: 1,
      allowanceGB: 268,
      billingNote: '月付 34 元，每 30 天自动刷新 268 GB。比极速A版多 9 元，增加 100 GB。',
      lineNote: '全 IEPL，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，多设备不限量同时在线。',
      promoNote: '实际优惠及长期折扣以结算页为准。',
      fitNote: '适合月用量约 170–268 GB 的用户。',
    },
    'JC-001-P05': {
      planType: 'recurring',
      includedMonths: 1,
      allowanceGB: 568,
      billingNote: '月付 68 元，每 30 天自动刷新 568 GB。四款常规月付中，用满额度时名义每 GB 最低。',
      lineNote: '全 IEPL，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，多设备不限量同时在线；未单列 7×24 运维标签。',
      promoNote: '实际优惠及长期折扣以结算页为准。',
      fitNote: '适合持续高用量场景；用不满时名义单价优势会下降。',
    },
    'JC-001-P06': {
      planType: 'recurring',
      includedMonths: 1,
      allowanceGB: 938,
      billingNote: '月付 138 元，每 30 天自动刷新 938 GB。',
      lineNote: '全 IEPL，单节点标称峰值 2.5 Gbps（商家描述，未实测）。',
      deviceNote: '全节点 1 倍计费，多设备不限量同时在线。',
      promoNote: '实际优惠及长期折扣以结算页为准。',
      fitNote: '适合高频多端大流量用户。',
    },
    'JC-001-P07': {
      planType: 'recurring',
      includedMonths: 1,
      allowanceGB: 500,
      billingNote: '展示价 680 元/月（定制套餐，最终配置与报价需向客服确认，不可直接当成标准在售月付比较）。',
      lineNote: '全 IPLC 接入，商家称提供美国原生家宽/纯净静态 IP（未经独立验证）。',
      deviceNote: '刷新日期、倍率、带宽上限、独享条件及售后 SLA 均需下单前书面确认。',
      promoNote: '大额付款（>500元）页面提示如一次性支付失败需联系人工客服。',
      fitNote: '仅面向有明确询价与定制需求的用户，单独分栏展示，不混入普通个人套餐排序。',
    },
  };
  return {
    planId: p.planId,
    rawName: p.rawName,
    rawPricePeriod: p.rawPricePeriod,
    rawTraffic: p.rawTraffic,
    currency: p.currency,
    firstPayment: p.firstPayment,
    minimumPeriod: p.minimumPeriod,
    monthlyEquivalent: p.monthlyEquivalent,
    monthlyPayableEligible: p.minimumPeriod === '月' && !p.isCustom,
    isCustom: p.isCustom,
    discountEligible: p.discountEligible,
    ...(details[p.planId] || {}),
  };
});

const guangsuyunPublic = {
  brandId: jc001.brandId,
  name: jc001.name,
  slug: 'guangsuyun',
  canonicalPath: '/brands/guangsuyun/',
  serviceType: '代理订阅服务（机场）— 非已验证的传统商业 VPN 产品',
  foundingYearRecorded: '2020年（资料另有 2022 年说法，需核实是否同名）',
  dataSnapshotDate: config.confirmedOn,
  verificationStatus: 'project_owner_approved',
  measurementStatus: 'not_tested',
  promoEnabled: true,
  promoUrl: jc001.promoUrl,
  promoCode: jc001.promoCode,
  promoCodeNote: '新人优惠码 AMM（实际优惠及适用范围以结算页为准，本站不预填折扣；永久C套餐与轻量B版明确不参加优惠打折）。',
  disclosure: '含推广链接，通过链接注册可能为本站带来佣金。推广合作不改变客观判断、类型向导与计算结果。',
  summary: jc001.summary,
  regionsSummary: {
    regular: '香港 ×20、台湾 ×5、日本 ×10、新加坡 ×10、美国 ×10、马来西亚 ×2（有明确数字合计 57，另列英/法/德/土/泰/巴西等，常规月付总览标 60+）',
    lightB: '香港 ×20、台湾 ×10、日本 ×10、新加坡 ×10、美国 ×10、韩国 ×2、阿根廷 ×2（有明确数字合计 64，另列马/越/菲/泰/印/德/法/英等）',
  },
  clientsNote: '页面显示提供 Android (5.0+)、iOS (12.0+)、macOS (10.15+)、Windows (10+) 客户端下载入口；但开发归属、具体软件名、第三方订阅兼容与实机安装结果均待核实。',
  paymentMethodsRecorded: '支付宝 / 微信 / USDT（以收银台为准）',
  unknownItems: [
    '具体退款政策、退款期限与取消续费规则',
    '并发公网 IP 上限与账号共享条款',
    '第三方客户端（如 Clash Verge Rev / Shadowrocket）实际订阅格式兼容测试',
    '晚高峰真实延迟、抖动、吞吐量及丢包率（本站尚未实测）',
    'AI/流媒体分地区实际登录与播放结果（仅商家页面列举）',
    '2020 年与 2022 年开业说法的主体归属复核',
    '历史连续可比价格序列与实时库存/在售状态',
  ],
  plans: jc001Plans,
  jc001BlockPresent: Boolean(jc001RawBlock),
};

fs.writeFileSync('src/data/approved/guangsuyun-public.json', JSON.stringify(guangsuyunPublic, null, 2));

// Neutral aggregate summary ONLY (no private promo URLs, no raw TXT!)
const brandsSummary = {
  snapshotDate: config.confirmedOn,
  verificationStatus: config.verificationStatus,
  verificationSource: config.verificationSource,
  stats,
  publicProfiles: [
    {
      brandId: 'JC-001',
      name: '光速云',
      path: '/brands/guangsuyun/',
      serviceType: '代理订阅服务（机场）',
      promoEnabled: true,
      measurementStatus: 'not_tested',
      planCount: jc001Plans.length,
    },
  ],
  stagedPolicy:
    '数据库其余 78 家档案（33 家推广组与 45 家中立非推广组）已按稳定 ID 完整导入私有 SQLite 台账并完成对账与冲突冻结。因缺乏独立实测与完整核验条款，本期不机械生成 79 个同模板公开评测页，仅在后续获得独立价值与核验证据后按批次开放。',
};
fs.writeFileSync('src/data/approved/brands-summary.json', JSON.stringify(brandsSummary, null, 2));

console.log('[data:import] Done. Wrote private SQLite/JSON and public-safe JC-001 snapshot.');
