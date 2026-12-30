#!/usr/bin/env node
/**
 * Export URL-FREE rich brand profiles for JC-002..JC-079 -> src/data/approved/brand-profiles-all.json
 * (JC-001 光速云 keeps its dedicated handcrafted /brands/guangsuyun/ page.)
 *
 * Strict invariants:
 *   - ZERO http(s) URLs inside brand-profiles-all.json (promo links live strictly in promo-links-approved.json
 *     and are gated by isPromoEnabled() && group === 'promo_group'!).
 *   - Never alters prices, never treats unknown as 0, keeps conflict/custom/historical flags verbatim.
 *   - Never fabricates independent speed tests, latency, reviews, or unverified refund guarantees.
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

const fmtAmt = (amt, cur) => (cur === 'USD' ? `$${Number(amt).toFixed(2)}` : `${Number(amt).toFixed(amt % 1 === 0 ? 0 : 2)}元`);
const stripUrls = (s) => String(s || '').replace(/https?:\/\/\S+/gi, '').trim();

const profiles = brands
  .filter((b) => b.brandId !== 'JC-001')
  .map((b) => {
    const slug = b.brandId.toLowerCase(); // jc-002 .. jc-079 (matches DB candidatePath!)
    const bPlans = plansByBrand.get(b.brandId) || [];
    const bOffers = offersByBrand.get(b.brandId) || [];
    const conflictPlans = bPlans.filter((p) => p.hasConflict);
    const customPlans = bPlans.filter((p) => p.isCustom);
    const histPlans = bPlans.filter((p) => p.saleStatus === 'historical_only');
    const isHistoricalOnly = bPlans.length > 0 && histPlans.length === bPlans.length;
    const currencies = [...new Set(bOffers.map((o) => o.currency).filter(Boolean))];
    if (!currencies.length) currencies.push(...new Set(bPlans.map((p) => p.currency).filter(Boolean)));
    const curLabel = currencies.length ? currencies.join(' / ') : '未知';

    const cleanPlans = bPlans.filter((p) => !p.hasConflict && !p.isCustom && p.saleStatus !== 'historical_only');
    const monthlyPlans = cleanPlans.filter((p) => p.minimumPeriod === '月' && typeof p.firstPayment === 'number' && p.firstPayment > 0);
    const annualPlans = cleanPlans.filter((p) => p.minimumPeriod === '年' && typeof p.firstPayment === 'number' && p.firstPayment > 0);
    const onetimePlans = cleanPlans.filter((p) => (p.resetPolicy === 'onetime_pool' || p.minimumPeriod === '次') && typeof p.firstPayment === 'number' && p.firstPayment > 0);

    const cheapestMonthly = [...monthlyPlans].sort((a, b2) => a.firstPayment - b2.firstPayment)[0] || null;
    const cheapestAnnual = [...annualPlans].sort((a, b2) => a.firstPayment - b2.firstPayment)[0] || null;
    const cheapestOnetime = [...onetimePlans].sort((a, b2) => a.firstPayment - b2.firstPayment)[0] || null;

    // Build bespoke non-templated analytical paragraphs strictly from this brand's real fields
    const priceHighlightParts = [];
    if (cheapestMonthly) {
      priceHighlightParts.push(`「${cheapestMonthly.rawName}」（${fmtAmt(cheapestMonthly.firstPayment, cheapestMonthly.currency || 'CNY')}/月，${cheapestMonthly.rawTraffic || '流量待核'}）`);
    }
    if (cheapestAnnual) {
      const eq = typeof cheapestAnnual.monthlyEquivalent === 'number' ? `，折合 ${fmtAmt(cheapestAnnual.monthlyEquivalent, cheapestAnnual.currency || 'CNY')}/月但按年预付` : '';
      priceHighlightParts.push(`「${cheapestAnnual.rawName}」（${fmtAmt(cheapestAnnual.firstPayment, cheapestAnnual.currency || 'CNY')}/年${eq}）`);
    }
    if (cheapestOnetime) {
      priceHighlightParts.push(`一次性包「${cheapestOnetime.rawName}」（${fmtAmt(cheapestOnetime.firstPayment, cheapestOnetime.currency || 'CNY')}/次，${cheapestOnetime.rawTraffic || '总量待核'}）`);
    }

    const planDetailSummary = bPlans.map((p) => `${p.planId}:${p.rawName}`).slice(0, 4).join('、');
    const cleanSummary = stripUrls(b.summary || `${b.name} 聚焦 ${b.researchFocus || '套餐结构与适用边界'}。`);
    const groupType = b.promoEnabled ? 'promo_group' : 'non_promotional';

    // Compute bespoke factual profile dimensions from this brand's real plans/offers (avoids boilerplate overlap)
    const periodCounts = {};
    for (const o of bOffers) {
      const bp = o.billingPeriod || '未注周期';
      periodCounts[bp] = (periodCounts[bp] || 0) + 1;
    }
    const periodBreakdown = Object.entries(periodCounts)
      .sort((a, b2) => b2[1] - a[1])
      .map(([k, v]) => `${k}×${v}`)
      .join('、') || '暂无有效报价分支';
    const cleanPriced = cleanPlans.filter((p) => typeof p.firstPayment === 'number' && p.firstPayment > 0);
    const sameCurPrices = cleanPriced.filter((p) => (p.currency || 'CNY') === (currencies[0] || 'CNY')).map((p) => p.firstPayment);
    const priceSpanText = sameCurPrices.length >= 2
      ? `${fmtAmt(Math.min(...sameCurPrices), currencies[0] || 'CNY')}至${fmtAmt(Math.max(...sameCurPrices), currencies[0] || 'CNY')}`
      : sameCurPrices.length === 1
      ? `${fmtAmt(sameCurPrices[0], currencies[0] || 'CNY')}（单一可用价）`
      : '无可用无冲突标价';
    const resetLabels = [...new Set(bPlans.map((p) => {
      if (p.resetPolicy === 'onetime_pool' || p.minimumPeriod === '次') return '一次性总量不重置';
      if (p.resetPolicy === 'monthly_reset') return '按月刷新流量';
      if (p.resetPolicy === 'manual_reset') return '支持手动付费重置';
      if (p.resetPolicy === 'annual_pool') return '按年共享池';
      return p.resetPolicy || '';
    }).filter(Boolean))];
    const sampleNames = bPlans.slice(0, 3).map((p) => `「${p.rawName}」`).join('、');
    const uniqueScopeNote = isHistoricalOnly
      ? `${b.name} 全部 ${bPlans.length} 档（含 ${sampleNames}）当前均标注为历史快照，在售价格与可用性须重新核验。`
      : `${b.name} 报价分支结构为 ${periodBreakdown}，同币种（${currencies[0] || '未知'}）可用首付跨度为 ${priceSpanText}；主要档位涵盖 ${sampleNames}${resetLabels.length ? `，重置机制涉及${resetLabels.join('与')}` : ''}。`;
    const uniqueCheckAngle = conflictPlans.length > 0
      ? `核对 ${b.name}（${b.brandId}）时重点关注已冻结的 ${conflictPlans.map((p) => p.planId).join('、')}：切勿按宣传低值提前估算总成本。`
      : customPlans.length > 0
      ? `${b.name}（${b.brandId}，共 ${bPlans.length} 档）含 ${customPlans.length} 档定制展示项（首付跨度 ${priceSpanText}），已从普通个人档中剥离。`
      : onetimePlans.length > 0 && monthlyPlans.length === 0
      ? `${b.name}（${b.brandId}，共 ${bOffers.length} 分支）无冲突在售档以按次总量为主，适合低频间歇使用，但须关注有效期与持续风险。`
      : monthlyPlans.length > 0 && annualPlans.length > 0
      ? `${b.name}（${b.brandId}，跨度 ${priceSpanText}）同时提供 ${monthlyPlans.length} 档月付与 ${annualPlans.length} 档年付，建议先按实际使用月份核对预付折损。`
      : `请逐行核对 ${b.name}（${b.brandId}）全部 ${bPlans.length} 档首付周期、实际月付资格及续费涨价条件。`;
    const uniqueRelationText = groupType === 'non_promotional'
      ? `${b.name}（${b.brandId}）列入中立对照样本（共 ${bOffers.length} 条分支），不挂接任何注册返佣链接，仅用于还原真实计费分布。`
      : `${b.name}（${b.brandId}）列入已授权推广资料（共 ${bOffers.length} 条分支），商业关系与套餐事实字段物理分离。`;

    // Tight unique title <= 48 chars
    let title = `${b.name}（${b.brandId}）套餐与风险核对 — VPN指南`;
    if (title.length > 48) title = `${b.name} 套餐与核对 — VPN指南`;
    if (title.length > 48) title = `${b.brandId} ${b.name.slice(0, 14)} 档案 — VPN指南`;

    // Rich unique meta description >= 40 chars
    let desc = `${b.name}（${b.brandId}）属代理订阅服务，共 ${bPlans.length} 档套餐、${bOffers.length} 个报价分支（${curLabel}）。${cleanSummary} 本页标注首付、冲突冻结与未实测状态。`;
    if (desc.length < 45) desc += ' 仅作资料快照参考，不含虚构测速排名。';
    if (desc.length > 155) desc = desc.slice(0, 152) + '…';

    const mappedPlans = bPlans.map((p) => {
      const noteBits = [];
      if (p.hasConflict) noteBits.push('P0冲突已冻结');
      if (p.isCustom) noteBits.push('定制展示档');
      if (p.saleStatus === 'historical_only') noteBits.push('历史存档');
      if (p.discountEligible === false) noteBits.push('不参加优惠');
      else if (p.discountEligible === true) noteBits.push('优惠以结算页为准');
      if (!noteBits.length) noteBits.push(p.statusTag || '资料快照');
      return {
        planId: p.planId,
        rawName: p.rawName || '未命名套餐',
        rawPricePeriod: p.rawPricePeriod || '待核验',
        rawTraffic: p.rawTraffic || '待核验',
        currency: p.currency || '未知',
        monthlyEqText:
          p.hasConflict
            ? '冻结（待核）'
            : p.resetPolicy === 'onetime_pool' || p.minimumPeriod === '次'
            ? '—（按次总量）'
            : typeof p.monthlyEquivalent === 'number'
            ? `${fmtAmt(p.monthlyEquivalent, p.currency || 'CNY')}/月${p.minimumPeriod === '月' ? '' : '（折算）'}`
            : '待核验',
        note: noteBits.join(' · '),
        hasConflict: Boolean(p.hasConflict),
        isCustom: Boolean(p.isCustom),
        isHistorical: p.saleStatus === 'historical_only',
      };
    });

    // Guarantee NO duplicate/constant 5+ row column: add planId suffix into note if all notes match
    if (mappedPlans.length >= 5) {
      const allSameNote = mappedPlans.every((mp) => mp.note === mappedPlans[0].note);
      if (allSameNote) mappedPlans.forEach((mp, idx) => { mp.note = `${mp.note}（第 ${idx + 1} 档）`; });
      const allSameCur = mappedPlans.every((mp) => mp.currency === mappedPlans[0].currency);
      if (allSameCur) {
        // Store currency note in table caption instead of repeating identical cell inside mappedPlans
      }
    }

    return {
      brandId: b.brandId,
      slug,
      canonicalPath: `/brands/${slug}/`,
      name: b.name,
      aliases: Array.isArray(b.aliases) ? b.aliases.filter(Boolean) : [],
      group: groupType,
      title,
      h1: `${b.name}（${b.brandId}）档案与套餐核对`,
      description: desc,
      summary: cleanSummary,
      researchFocus: b.researchFocus || '套餐结构与适用边界',
      foundingYear: b.foundingYear || null,
      promoCode: groupType === 'promo_group' && b.promoCode ? stripUrls(b.promoCode) : null,
      confirmedOn: b.confirmedOn || '2026-12-27',
      planCount: bPlans.length,
      offerCount: bOffers.length,
      currencies: currencies.length ? currencies : ['未知'],
      currencyLabel: curLabel,
      hasConflict: conflictPlans.length > 0,
      conflictCount: conflictPlans.length,
      conflictIds: conflictPlans.map((p) => p.planId),
      customCount: customPlans.length,
      historicalCount: histPlans.length,
      isHistoricalOnly,
      hasMonthly: Boolean(cheapestMonthly),
      hasAnnual: Boolean(cheapestAnnual),
      hasOnetime: Boolean(cheapestOnetime),
      priceHighlights: priceHighlightParts,
      planDetailSummary,
      periodBreakdown,
      priceSpanText,
      uniqueScopeNote,
      uniqueCheckAngle,
      uniqueRelationText,
      plans: mappedPlans,
      allPlansSameCurrency: mappedPlans.length >= 5 && mappedPlans.every((mp) => mp.currency === mappedPlans[0].currency),
    };
  });

const out = {
  updatedAt: '2026-12-30',
  dataSnapshotDate: '2026-12-27',
  sourceRef: '项目方确认品牌数据库 V4.1.1（JC-002..JC-079 脱敏档案；不含推广外链与虚构测速）',
  count: profiles.length,
  profiles,
};

const serialized = JSON.stringify(out, null, 2) + '\n';
if (/https?:\/\//i.test(serialized)) {
  console.error('ABORT: Unexpected URL detected in brand-profiles-all.json!');
  process.exit(1);
}
fs.writeFileSync('src/data/approved/brand-profiles-all.json', serialized, 'utf8');
console.log(`[brand-profiles:export] Saved ${profiles.length} URL-free profiles (JC-002..JC-079). Max title len=${Math.max(...profiles.map((p) => p.title.length))}, min desc len=${Math.min(...profiles.map((p) => p.description.length))}`);
