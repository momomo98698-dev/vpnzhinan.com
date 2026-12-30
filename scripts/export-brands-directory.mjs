#!/usr/bin/env node
/**
 * Export public-safe, ZERO-PROMO-URL 79-brand directory snapshot from
 * private/imports/{brands,plans,offers}.json -> src/data/approved/brands-directory.json
 *
 * Strict compliance:
 *   - Includes NO affiliate/promo URLs for ANY brand (JC-002..JC-034 URLs stay strictly private!).
 *   - Never fabricates speed/latency/reviews or treats unknown prices as 0.
 *   - Clearly separates promotional group vs neutral non-promotional group (JC-035..JC-079).
 *   - Flags P0 conflicts (hasConflict), custom display rows (isCustom), and historical_only rows.
 */
import fs from 'node:fs';

const brands = JSON.parse(fs.readFileSync('private/imports/brands.json', 'utf8')).brands;
const plans = JSON.parse(fs.readFileSync('private/imports/plans.json', 'utf8')).plans;
const offers = JSON.parse(fs.readFileSync('private/imports/offers.json', 'utf8')).offers;

const plansByBrand = new Map();
for (const p of plans) {
  if (!plansByBrand.has(p.brandId)) plansByBrand.set(p.brandId, []);
  plansByBrand.get(p.brandId).push(p);
}
const offersByBrand = new Map();
for (const o of offers) {
  if (!offersByBrand.has(o.brandId)) offersByBrand.set(o.brandId, []);
  offersByBrand.get(o.brandId).push(o);
}
const planMeta = new Map(plans.map((p) => [p.planId, p]));

const fmtAmt = (amt, cur) => (cur === 'USD' ? `$${Number(amt).toFixed(2)}` : `${Number(amt).toFixed(amt % 1 === 0 ? 0 : 2)}元`);

const directory = brands.map((b) => {
  const bPlans = plansByBrand.get(b.brandId) || [];
  const bOffers = offersByBrand.get(b.brandId) || [];
  const conflictPlans = bPlans.filter((p) => p.hasConflict);
  const customPlans = bPlans.filter((p) => p.isCustom);
  const histPlans = bPlans.filter((p) => p.saleStatus === 'historical_only');
  const isHistoricalOnly = bPlans.length > 0 && histPlans.length === bPlans.length;

  // Currencies seen in non-conflict offers (fallback to all offers)
  const currencies = [...new Set(bOffers.map((o) => o.currency).filter(Boolean))];
  if (!currencies.length) currencies.push(...new Set(bPlans.map((p) => p.currency).filter(Boolean)));

  // Valid, clean offers for factual cheapest entry summary (never mix conflict / custom / historical / null / <=0!)
  const cleanOffers = bOffers.filter((o) => {
    const pm = planMeta.get(o.planId);
    if (!pm) return false;
    if (pm.hasConflict || pm.isCustom || pm.saleStatus === 'historical_only') return false;
    return typeof o.listedAmount === 'number' && Number.isFinite(o.listedAmount) && o.listedAmount > 0 && o.currency;
  });

  const hasMonthlyPayable = cleanOffers.some((o) => o.monthlyPayableEligible === true);
  const hasOnetimePool = bPlans.some((p) => !p.hasConflict && !p.isCustom && (p.resetPolicy === 'onetime_pool' || p.minimumPeriod === '次'));
  const hasAnnual = cleanOffers.some((o) => /年/.test(o.billingPeriod || ''));

  // Group cheapest sample per currency without cross-currency conversion
  const monthlyClean = cleanOffers.filter((o) => o.monthlyPayableEligible === true).sort((a, b2) => a.listedAmount - b2.listedAmount);
  const annualClean = cleanOffers.filter((o) => /年/.test(o.billingPeriod || '')).sort((a, b2) => a.listedAmount - b2.listedAmount);
  const onetimeClean = cleanOffers.filter((o) => o.billingPeriod === '次' || planMeta.get(o.planId)?.resetPolicy === 'onetime_pool').sort((a, b2) => a.listedAmount - b2.listedAmount);
  const otherClean = cleanOffers.sort((a, b2) => a.listedAmount - b2.listedAmount);

  const parts = [];
  if (monthlyClean.length) parts.push(`月付 ${fmtAmt(monthlyClean[0].listedAmount, monthlyClean[0].currency)}起`);
  if (annualClean.length) parts.push(`年付 ${fmtAmt(annualClean[0].listedAmount, annualClean[0].currency)}起`);
  if (onetimeClean.length) parts.push(`按次 ${fmtAmt(onetimeClean[0].listedAmount, onetimeClean[0].currency)}起`);
  if (!parts.length && otherClean.length) {
    parts.push(`${otherClean[0].billingPeriod || '周期'} ${fmtAmt(otherClean[0].listedAmount, otherClean[0].currency)}起`);
  }

  let billingSummary = parts.join(' / ');
  if (!billingSummary) {
    if (isHistoricalOnly) billingSummary = '历史记录（已停售或待核）';
    else if (conflictPlans.length) billingSummary = '含冲突已冻结，待核验';
    else billingSummary = '待核验（无公开有效报价）';
  }

  const tags = [];
  if (hasMonthlyPayable) tags.push('可单月付');
  if (hasOnetimePool) tags.push('含一次性总量包');
  if (!hasMonthlyPayable && hasAnnual) tags.push('偏长周期预付');
  if (customPlans.length) tags.push(`含 ${customPlans.length} 条定制档已隔离`);
  if (conflictPlans.length) tags.push(`含 ${conflictPlans.length} 条 P0 冲突已冻结`);
  if (isHistoricalOnly) tags.push('历史存档');
  else if (histPlans.length) tags.push(`含 ${histPlans.length} 条历史记录`);
  if (!tags.length) tags.push('资料已入库 · 待细核');

  return {
    brandId: b.brandId,
    name: b.name,
    aliases: Array.isArray(b.aliases) ? b.aliases.filter(Boolean) : [],
    publicPath: b.brandId === 'JC-001' ? '/brands/guangsuyun/' : `/brands/${b.brandId.toLowerCase()}/`,
    group: b.brandId === 'JC-001' ? 'primary_public' : b.promoEnabled ? 'promo_group_linked' : 'non_promotional',
    groupLabel: b.brandId === 'JC-001' ? '推广组 · 已公开档案' : b.promoEnabled ? '推广组 · 已开放档案' : '中立非推广组',
    planCount: bPlans.length,
    offerCount: bOffers.length,
    currencies: currencies.length ? currencies : ['未知'],
    billingSummary,
    hasMonthlyPayable,
    hasOnetimePool,
    hasAnnual,
    hasConflict: conflictPlans.length > 0,
    conflictCount: conflictPlans.length,
    isHistoricalOnly,
    hasUSD: currencies.includes('USD'),
    researchFocus: b.researchFocus || '套餐结构与适用边界',
    checkTip: tags.join(' · '),
    confirmedOn: b.confirmedOn || '2026-12-27',
  };
});

// Safety invariant: ZERO http(s) URLs in this file!
const serialized = JSON.stringify({
  updatedAt: '2026-12-30',
  dataSnapshotDate: '2026-12-27',
  sourceRef: '项目方确认品牌数据库 V4.1.1（仅公开脱敏汇总与结构特征；不包含 JC-002..JC-034 推广外链）',
  totalBrands: directory.length,
  stats: {
    promoGroupCount: directory.filter((x) => x.group !== 'non_promotional').length,
    nonPromoCount: directory.filter((x) => x.group === 'non_promotional').length,
    monthlyEligibleCount: directory.filter((x) => x.hasMonthlyPayable).length,
    onetimePoolCount: directory.filter((x) => x.hasOnetimePool).length,
    usdBrandCount: directory.filter((x) => x.hasUSD).length,
    conflictBrandCount: directory.filter((x) => x.hasConflict).length,
    historicalOnlyCount: directory.filter((x) => x.isHistoricalOnly).length,
  },
  brands: directory,
}, null, 2) + '\n';

if (/https?:\/\//i.test(serialized)) {
  console.error('ABORT: Unexpected URL detected in public brands-directory.json!');
  process.exit(1);
}

fs.writeFileSync('src/data/approved/brands-directory.json', serialized, 'utf8');
const parsed = JSON.parse(serialized);
console.log('[brands:export] Saved 79-brand safe directory:', parsed.stats);

// Separately export owner-authorized verbatim promo links (JC-001..JC-034 ONLY).
// Imported strictly behind isPromoEnabled() so dist-no-promo emits 0 promo links!
const promoRaw = JSON.parse(fs.readFileSync('private/imports/promo-links.json', 'utf8')).promoLinks;
const authorizedPromo = promoRaw
  .filter((x) => /^JC-0(0[1-9]|[12]\d|3[0-4])$/.test(x.brandId) && x.url && /^https?:\/\//.test(x.url))
  .map((x) => ({
    brandId: x.brandId,
    url: x.url,
    fieldType: x.fieldType || '推广注册链接',
    authorizedBy: 'project_owner',
    authorizedOn: '2026-12-30',
  }));
if (authorizedPromo.length !== 34) {
  console.error(`ABORT: Expected 34 authorized promo links, got ${authorizedPromo.length}`);
  process.exit(1);
}
fs.writeFileSync(
  'src/data/approved/promo-links-approved.json',
  JSON.stringify({ updatedAt: '2026-12-30', authorizedBy: 'project_owner', count: authorizedPromo.length, links: authorizedPromo }, null, 2) + '\n',
  'utf8'
);
console.log(`[brands:export] Saved ${authorizedPromo.length} owner-authorized verbatim promo links (JC-001..JC-034 only).`);
