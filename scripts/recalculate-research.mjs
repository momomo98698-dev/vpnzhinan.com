#!/usr/bin/env node
/**
 * Phase 04 — Original Usage-Frequency & Billing-Cycle Cost Research Recalculation
 *
 * Topic: 不同使用频率与付款周期如何影响 VPN 和代理订阅服务的实际消费成本
 * Uses src/lib/calculations/cost.mjs as the single calculation source of truth.
 * Outputs:
 *   - src/data/approved/cost-research.json (public-safe dataset)
 *   - public/data/usage-cost-study.csv (reproducible CSV download)
 *   - public/data/usage-cost-input-template.csv (template for readers)
 *   - private/experiments/research-record.json (full provenance snapshot)
 */
import fs from 'node:fs';
import { calculatePlanCost, CALCULATION_VERSION, formatNumber } from '../src/lib/calculations/cost.mjs';

const jc001 = JSON.parse(fs.readFileSync('src/data/approved/guangsuyun-public.json', 'utf8'));

// Representative plan definitions from owner-approved snapshot (JC-001) + baseline synthetic rule check
const researchPlans = [
  {
    id: 'JC-001-P01',
    label: '光速云 · 致敬斯诺克147永久C套餐（一次性总量）',
    source: 'owner_approved_snapshot_2026-12-27',
    currency: 'CNY',
    planType: 'onetime',
    firstPayment: 147,
    minimumPeriod: 'onetime',
    includedMonths: null,
    monthlyPayableEligible: false,
    renewalAmount: null,
    renewalKnown: false,
    allowanceGB: 247,
    resetPolicy: 'onetime_pool',
    rolloverPolicy: '同一总量包持续扣减，商家标注永久不过期（未独立核实）',
    promoStatus: 'excluded',
  },
  {
    id: 'JC-001-P02',
    label: '光速云 · 轻量B版（年付，每30天刷新69GB）',
    source: 'owner_approved_snapshot_2026-12-27',
    currency: 'CNY',
    planType: 'recurring',
    firstPayment: 99,
    minimumPeriod: 'year',
    includedMonths: 12,
    monthlyPayableEligible: false,
    renewalAmount: 99,
    renewalKnown: false, // Renewal price assumed equal only for labeled sensitivity note; mark unknown in output
    allowanceGB: 69,
    resetPolicy: 'purchase_date_30_days',
    rolloverPolicy: '未用流量不结转（按每30天刷新理解）',
    promoStatus: 'excluded',
  },
  {
    id: 'JC-001-P03',
    label: '光速云 · 极速A版（月付，每30天刷新168GB）',
    source: 'owner_approved_snapshot_2026-12-27',
    currency: 'CNY',
    planType: 'recurring',
    firstPayment: 25,
    minimumPeriod: 'month',
    includedMonths: 1,
    monthlyPayableEligible: true,
    renewalAmount: 25,
    renewalKnown: true,
    allowanceGB: 168,
    resetPolicy: 'purchase_date_30_days',
    rolloverPolicy: '未用流量不结转',
    promoStatus: 'none',
  },
];

// Usage frequency scenarios (months actually needed in 12 months, plus light monthly GB assumption)
const scenarios = [
  { id: 'S1', name: '偶发出行（全年仅用 1 个月）', monthsUsed: 1, monthlyGB: 25 },
  { id: 'S2', name: '季度短期（全年共 2 个月）', monthsUsed: 2, monthlyGB: 30 },
  { id: 'S3', name: '低频间断（全年共 3 个月）', monthsUsed: 3, monthlyGB: 35 },
  { id: 'S4', name: '半年度使用（全年共 4 个月）', monthsUsed: 4, monthlyGB: 40 },
  { id: 'S5', name: '阶段性办公（全年共 6 个月）', monthsUsed: 6, monthlyGB: 50 },
  { id: 'S6', name: '长期轻度（全年用满 12 个月）', monthsUsed: 12, monthlyGB: 50 },
];

const results = [];
const csvRows = [
  'scenarioId,scenarioName,planId,planLabel,currency,planType,firstPayment,monthlyPayableEligible,monthlyEquivalent,usageMonths,trafficDemandGB,cyclesRequired,totalSpendForUsage,actualMonthlyCost,unusedPrepaidCost,status,note',
];

for (const sc of scenarios) {
  for (const plan of researchPlans) {
    const totalTrafficDemand = sc.monthsUsed * sc.monthlyGB;
    const calc = calculatePlanCost({
      currency: plan.currency,
      planType: plan.planType,
      firstPayment: plan.firstPayment,
      minimumPeriod: plan.minimumPeriod,
      includedMonths: plan.includedMonths,
      actualUsageMonths: sc.monthsUsed,
      monthlyPayableEligible: plan.monthlyPayableEligible,
      renewalAmount: plan.renewalAmount,
      renewalKnown: plan.renewalKnown,
      allowanceGB: plan.allowanceGB,
      usageTrafficGB: sc.monthlyGB,
      trafficMultiplier: 1,
      alreadyBilled: false,
      resetPolicy: plan.resetPolicy,
      rolloverPolicy: plan.rolloverPolicy,
      promoStatus: plan.promoStatus,
    });

    // Feasibility check (traffic capacity under 1x multiplier)
    let feasible = true;
    let feasibilityNote = '满足假设用量';
    if (plan.planType === 'onetime') {
      if (totalTrafficDemand > plan.allowanceGB) {
        feasible = false;
        feasibilityNote = `总需求 ${totalTrafficDemand}GB 超出一次性包 ${plan.allowanceGB}GB，需另行补购（未计补购费）`;
      } else {
        feasibilityNote = `总需求 ${totalTrafficDemand}GB ≤ 247GB，剩 ${plan.allowanceGB - totalTrafficDemand}GB`;
      }
    } else if (sc.monthlyGB > plan.allowanceGB) {
      feasible = false;
      feasibilityNote = `单月需求 ${sc.monthlyGB}GB 超出月度额度 ${plan.allowanceGB}GB`;
    } else if (plan.minimumPeriod === 'year' && sc.monthsUsed < 12) {
      feasibilityNote = `需整年预付；${12 - sc.monthsUsed} 个月闲置（未用预付折算 ${formatNumber(calc.unusedPrepaidCost, 2)} 元）`;
    } else if (plan.minimumPeriod === 'year' && !plan.renewalKnown) {
      feasibilityNote = '续费价格以次年结算页为准';
    }

    const row = {
      scenarioId: sc.id,
      scenarioName: sc.name,
      monthsUsed: sc.monthsUsed,
      monthlyGB: sc.monthlyGB,
      totalTrafficDemandGB: totalTrafficDemand,
      planId: plan.id,
      planLabel: plan.label,
      currency: plan.currency,
      planType: plan.planType,
      firstPayment: plan.firstPayment,
      monthlyPayableEligible: plan.monthlyPayableEligible,
      monthlyEquivalent: calc.monthlyEquivalent !== null ? Number(formatNumber(calc.monthlyEquivalent, 2)) : null,
      cyclesRequired: calc.cyclesRequired,
      totalSpendForUsage: calc.totalSpendForUsage !== null ? Number(formatNumber(calc.totalSpendForUsage, 2)) : null,
      actualMonthlyCost: calc.actualMonthlyCost !== null ? Number(formatNumber(calc.actualMonthlyCost, 2)) : null,
      unusedPrepaidCost: calc.unusedPrepaidCost !== null ? Number(formatNumber(calc.unusedPrepaidCost, 2)) : null,
      feasible,
      feasibilityNote,
      status: calc.status,
    };
    results.push(row);

    csvRows.push([
      sc.id,
      `"${sc.name}"`,
      plan.id,
      `"${plan.label}"`,
      plan.currency,
      plan.planType,
      plan.firstPayment,
      plan.monthlyPayableEligible,
      row.monthlyEquivalent ?? '',
      sc.monthsUsed,
      totalTrafficDemand,
      row.cyclesRequired ?? '',
      row.totalSpendForUsage ?? '',
      row.actualMonthlyCost ?? '',
      row.unusedPrepaidCost ?? '',
      row.status,
      `"${feasibilityNote}"`,
    ].join(','));
  }
}

// Generic illustrative threshold comparison (年付96元 vs 月付20元 vs 一次性147元/247GB)
const breakevenMonthlyVsAnnual = [];
for (let m = 1; m <= 12; m++) {
  const annual99 = calculatePlanCost({ currency: 'CNY', planType: 'recurring', firstPayment: 99, minimumPeriod: 'year', includedMonths: 12, actualUsageMonths: m, monthlyPayableEligible: false, renewalAmount: 99 });
  const monthly25 = calculatePlanCost({ currency: 'CNY', planType: 'recurring', firstPayment: 25, minimumPeriod: 'month', includedMonths: 1, actualUsageMonths: m, monthlyPayableEligible: true, renewalAmount: 25 });
  const onetime147 = calculatePlanCost({ currency: 'CNY', planType: 'onetime', firstPayment: 147, actualUsageMonths: m, allowanceGB: 247 });
  breakevenMonthlyVsAnnual.push({
    months: m,
    annual99Total: Number(formatNumber(annual99.totalSpendForUsage, 2)),
    annual99ActualMonthly: Number(formatNumber(annual99.actualMonthlyCost, 2)),
    monthly25Total: Number(formatNumber(monthly25.totalSpendForUsage, 2)),
    monthly25ActualMonthly: Number(formatNumber(monthly25.actualMonthlyCost, 2)),
    onetime147Total: Number(formatNumber(onetime147.totalSpendForUsage, 2)),
    onetime147ActualMonthly: Number(formatNumber(onetime147.actualMonthlyCost, 2)),
  });
}

// Also compute aggregate owner-DB distribution (non-sensitive, CNY only, excluding conflicts & customs)
const privatePlans = JSON.parse(fs.readFileSync('private/imports/plans.json', 'utf8')).plans;
const validCnyAnnual = privatePlans.filter(
  (p) => p.currency === 'CNY' && p.minimumPeriod === '年' && !p.hasConflict && !p.isCustom && typeof p.firstPayment === 'number' && p.firstPayment > 0
);
const validCnyMonthly = privatePlans.filter(
  (p) => p.currency === 'CNY' && p.minimumPeriod === '月' && !p.hasConflict && !p.isCustom && typeof p.firstPayment === 'number' && p.firstPayment > 0
);
const validCnyOnetime = privatePlans.filter(
  (p) => p.currency === 'CNY' && p.minimumPeriod === '次' && !p.hasConflict && !p.isCustom && typeof p.firstPayment === 'number' && p.firstPayment > 0
);
const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const dbAggregate = {
  scope: '私有库 V4.1.1 中已排除 P0 冲突与定制/展示档后的 CNY 报价分布（不含 USD，不做跨币种混算）',
  annualCount: validCnyAnnual.length,
  annualFirstPaymentMedian: Number(formatNumber(median(validCnyAnnual.map((p) => p.firstPayment)), 2)),
  annualMonthlyEqMedian: Number(formatNumber(median(validCnyAnnual.map((p) => p.monthlyEquivalent).filter((v) => typeof v === 'number')), 2)),
  monthlyCount: validCnyMonthly.length,
  monthlyFirstPaymentMedian: Number(formatNumber(median(validCnyMonthly.map((p) => p.firstPayment)), 2)),
  onetimeCount: validCnyOnetime.length,
  onetimeFirstPaymentMedian: Number(formatNumber(median(validCnyOnetime.map((p) => p.firstPayment)), 2)),
  excludedConflictsCount: privatePlans.filter((p) => p.hasConflict).length,
  excludedCustomCount: privatePlans.filter((p) => p.isCustom).length,
};

const privateOffers = JSON.parse(fs.readFileSync('private/imports/offers.json', 'utf8')).offers;
const usdOffers = privateOffers.filter((o) => o.currency === 'USD' && typeof o.listedAmount === 'number');
const usdByPeriod = {};
for (const o of usdOffers) {
  const k = o.billingPeriod || 'unknown';
  if (!usdByPeriod[k]) usdByPeriod[k] = [];
  usdByPeriod[k].push(o.listedAmount);
}
const usdAggregate = {
  scope: '私有库 V4.1.1 全部 USD 报价分支（严格与 CNY 分组，不做无日期汇率换算）',
  brandCount: new Set(usdOffers.map((o) => o.brandId)).size,
  offerCount: usdOffers.length,
  periods: Object.entries(usdByPeriod).map(([period, vals]) => ({
    billingPeriod: period,
    count: vals.length,
    minUSD: Number(formatNumber(Math.min(...vals), 2)),
    maxUSD: Number(formatNumber(Math.max(...vals), 2)),
    medianUSD: Number(formatNumber(median(vals), 2)),
  })),
};

const privateConflicts = JSON.parse(fs.readFileSync('private/imports/conflicts.json', 'utf8')).conflicts;
const p0PlanConflicts = privateConflicts.filter((c) => c.severity === 'P0' && c.entityId.startsWith('JC-'));
const conflictSummary = {
  totalFrozenPlanConflicts: p0PlanConflicts.length,
  priceAndResetConflictCount: p0PlanConflicts.filter((c) => c.summary.includes('售价及重置费')).length,
  quotaDoubleValueOnlyCount: p0PlanConflicts.filter((c) => !c.summary.includes('售价及重置费')).length,
  note: '全部 P0 双值冲突档位已冻结并排除自动排序/比较；不暴露未获准推广链接。',
};

const researchRecord = {
  researchId: 'RES-2026-USAGE-COST-01',
  title: '不同使用频率与付款周期如何影响 VPN 和代理订阅服务的实际消费成本',
  methodVersion: '1.1.0',
  calculationVersion: CALCULATION_VERSION,
  reviewDate: '2026-12-30',
  dataSnapshotDate: jc001.dataSnapshotDate,
  sampleDefinition: '以项目方确认的 JC-001 光速云三类典型计费档（一次性总量、年付月刷、常规月付）做复算样例，并汇总私有库 V4.1.1 全部无冲突非定制 CNY 报价分布（另行分组列示 USD 报价）。',
  eligibility: '排除 14 条 P0 双值/冲突档位、定制/展示价档位；CNY 与 USD 严格分币种统计；保留 1 倍流量假设。',
  assumptions: [
    '月付续费假设与首期同价，实际续费以商家结算页为准。',
    '年付档仅在全年均需覆盖时发挥 8.25 元/月折算价优势；中途停用通常不退未用月份。',
    '一次性总量包不按月失效的前提源自商家页面描述，未经过独立持续运营核验。',
    '未计入潜在汇率差异、支付手续费、第三方客户端应用费用及节点高倍率流量消耗。',
  ],
  inputSnapshot: { researchPlans, scenarios },
  evidenceIds: ['EV-DB-JC-001-P01', 'EV-DB-JC-001', 'EV-CALC-V1.1'],
  results,
  breakevenMonthlyVsAnnual,
  dbAggregate,
  usdAggregate,
  conflictSummary,
  keyFindings: [
    '全年仅用 1–3 个月时，极速A版（25 元/月）总现金支出为 25–75 元，低于轻量B版年付首付（99 元），且可随时停付。',
    '从第 4 个月起（4 × 25 = 100 元 > 99 元），若月用量不超过 69 GB，年付轻量B版的总现金支出开始低于按月购买极速A版（临界区间出现在 3–4 个月之间）。',
    '一次性总量包（147 元 / 247 GB）在「跨度长但总用量小」时避免闲置月费流失；若假设全年分散使用 6 个月 × 40 GB = 240 GB，总支出 147 元低于月付 6 期 150 元；但一旦总需求超过 247 GB，必须另行补购或重买。',
    '在私有库 V4.1.1 无冲突 CNY 报价中，年付首付中位数与常规月付单期价差异显著：把年付折算月均放进“月付榜”会严重低估首付现金风险。',
  ],
  limitations: [
    '本成本研究不构成速度、稳定性、解锁能力或退款可靠性的实测结论。',
    '所有套餐性能与「永久有效」表述均为商家页面记载，本站尚未独立测速或复核退款案例。',
    '若节点存在 >1 倍流量计费，实际可用 GB 将按倍率等比下降（可用 /tools/cost/ 复算）。',
  ],
  performanceTestsStatus: 'BLOCKED（无自有/授权独立测速环境，性能结论不生成、不虚构）',
};

fs.mkdirSync('src/data/approved', { recursive: true });
fs.mkdirSync('public/data', { recursive: true });
fs.mkdirSync('private/experiments', { recursive: true });

fs.writeFileSync('src/data/approved/cost-research.json', JSON.stringify(researchRecord, null, 2));
fs.writeFileSync('private/experiments/research-record.json', JSON.stringify(researchRecord, null, 2));
fs.writeFileSync('public/data/usage-cost-study.csv', '\uFEFF' + csvRows.join('\n') + '\n');
fs.writeFileSync(
  'public/data/usage-cost-input-template.csv',
  '\uFEFFplanId,currency,planType,firstPayment,includedMonths,actualUsageMonths,renewalAmount,allowanceGB,usageTrafficGB,trafficMultiplier,alreadyBilled\nJC-001-P02,CNY,recurring,99,12,3,99,69,35,1,false\nJC-001-P03,CNY,recurring,25,1,3,25,168,35,1,false\nJC-001-P01,CNY,onetime,147,,3,,247,35,1,false\n'
);

console.log('[research:recalculate] Done. Results rows:', results.length, '| DB CNY aggregate:', JSON.stringify(dbAggregate));
