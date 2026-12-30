/**
 * Pure calculation engine for vpnzhinan.com (VPN指南 / VPN Compass).
 * Shared identically by browser interactive calculator, Astro SSR/static summaries,
 * research recalculation CLI, and unit tests.
 *
 * Rules:
 * - Zero promotional weight or brand bias.
 * - Never treat unknown/null price as 0.
 * - Never treat annual-only low monthly equivalent as monthly-payable.
 * - Never fabricate monthly validity for one-time traffic packs.
 * - Never double-multiply already-billed traffic.
 * - Keep currencies strictly separated unless explicit verified FX input is provided.
 * - Round ONLY at display time.
 */

export const CALCULATION_VERSION = '1.1.0';

export const PERIOD_MONTHS = {
  month: 1,
  quarter: 3,
  half_year: 6,
  year: 12,
  two_years: 24,
  three_years: 36,
};

/**
 * Round a finite number strictly for display.
 * @param {number | null | undefined} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '待核验';
  const factor = 10 ** decimals;
  return (Math.round((value + Number.EPSILON) * factor) / factor).toFixed(decimals);
}

/**
 * Compute traffic billing amount.
 * @param {{
 *   amountGB: number | null | undefined,
 *   multiplier?: number | null | undefined,
 *   alreadyBilled?: boolean
 * }} input
 */
export function calculateTrafficBilling(input) {
  const { amountGB, multiplier = 1, alreadyBilled = false } = input || {};
  if (typeof amountGB !== 'number' || !Number.isFinite(amountGB)) {
    return { status: 'pending_verification', reason: '缺少有效流量数值', billedGB: null, formula: null };
  }
  if (amountGB < 0) {
    return { status: 'invalid', reason: '流量不能为负数', billedGB: null, formula: null };
  }
  if (alreadyBilled) {
    return {
      status: 'ok',
      alreadyBilled: true,
      appliedMultiplier: null,
      billedGB: amountGB,
      displayGB: `${formatNumber(amountGB, 2)} GB`,
      formula: `已计费流量 ${amountGB} GB（不重复乘倍率）`,
    };
  }
  if (typeof multiplier !== 'number' || !Number.isFinite(multiplier) || multiplier <= 0) {
    return { status: 'pending_verification', reason: '关键流量倍率缺失或无效（必须 > 0）', billedGB: null, formula: null };
  }
  const billedGB = amountGB * multiplier;
  return {
    status: 'ok',
    alreadyBilled: false,
    appliedMultiplier: multiplier,
    billedGB,
    displayGB: `${formatNumber(billedGB, 2)} GB`,
    formula: `${amountGB} GB × ${multiplier} 倍 = ${formatNumber(billedGB, 2)} GB`,
  };
}

/**
 * Core subscription/one-time cost calculation.
 * @param {{
 *   currency?: string | null,
 *   planType?: 'recurring' | 'onetime' | 'unknown',
 *   firstPayment?: number | null,
 *   minimumPeriod?: keyof typeof PERIOD_MONTHS | 'onetime' | 'day' | 'unknown',
 *   includedMonths?: number | null,
 *   actualUsageMonths?: number | null,
 *   monthlyPayableEligible?: boolean | null,
 *   renewalAmount?: number | null,
 *   renewalKnown?: boolean,
 *   allowanceGB?: number | null,
 *   usageTrafficGB?: number | null,
 *   trafficMultiplier?: number | null,
 *   alreadyBilled?: boolean,
 *   resetPolicy?: string | null,
 *   rolloverPolicy?: string | null,
 *   promoStatus?: 'none' | 'active' | 'expired' | 'excluded' | 'unknown',
 *   promoDiscount?: number | null,
 *   sourceConflict?: boolean,
 *   conflictReason?: string | null,
 *   unknownFields?: string[]
 * }} input
 */
export function calculatePlanCost(input) {
  const errors = [];
  const warnings = [];
  const unknownFields = Array.isArray(input?.unknownFields) ? [...input.unknownFields] : [];

  if (input?.sourceConflict) {
    return {
      calculationVersion: CALCULATION_VERSION,
      status: 'conflict',
      canSortOrCompare: false,
      canUsePromo: false,
      errors: [input.conflictReason || '存在来源冲突，相关金额/额度与排序已冻结，需人工核实。'],
      warnings,
      unknownFields,
      currency: input.currency || null,
      firstPayment: null,
      monthlyPayableEligible: false,
      monthlyEquivalent: null,
      totalSpendForUsage: null,
      actualMonthlyCost: null,
      unusedPrepaidCost: null,
      cyclesRequired: null,
      trafficBilling: null,
    };
  }

  const currency = typeof input?.currency === 'string' && input.currency.trim() ? input.currency.trim() : null;
  if (!currency) unknownFields.push('币种');

  const firstPayment = input?.firstPayment;
  if (firstPayment === null || firstPayment === undefined || firstPayment === '') {
    return {
      calculationVersion: CALCULATION_VERSION,
      status: 'pending_verification',
      canSortOrCompare: false,
      canUsePromo: false,
      errors: ['首付金额未知，按规范不得当作 0 元处理。'],
      warnings,
      unknownFields: Array.from(new Set([...unknownFields, '首付金额'])),
      currency,
      firstPayment: null,
      monthlyPayableEligible: false,
      monthlyEquivalent: null,
      totalSpendForUsage: null,
      actualMonthlyCost: null,
      unusedPrepaidCost: null,
      cyclesRequired: null,
      trafficBilling: null,
    };
  }

  if (typeof firstPayment !== 'number' || !Number.isFinite(firstPayment) || firstPayment < 0) {
    return {
      calculationVersion: CALCULATION_VERSION,
      status: 'invalid',
      canSortOrCompare: false,
      canUsePromo: false,
      errors: ['首付金额必须为非负有限数字。'],
      warnings,
      unknownFields,
      currency,
      firstPayment: null,
      monthlyPayableEligible: false,
      monthlyEquivalent: null,
      totalSpendForUsage: null,
      actualMonthlyCost: null,
      unusedPrepaidCost: null,
      cyclesRequired: null,
      trafficBilling: null,
    };
  }

  if (firstPayment > 1e7) {
    warnings.push('输入金额超过常规个人套餐极值（10,000,000），请复核小数点与币种单位。');
  }

  const promoStatus = input?.promoStatus || 'none';
  if (promoStatus === 'expired') {
    warnings.push('关联促销已过期，本结果不使用过期优惠，不得展示在有效优惠区。');
  } else if (promoStatus === 'excluded') {
    warnings.push('此套餐明确不参加优惠打折，已按原价计算。');
  }

  const canUsePromo = promoStatus === 'active' && !input?.sourceConflict;
  const planType = input?.planType || 'recurring';

  const trafficBilling =
    input?.usageTrafficGB !== undefined && input?.usageTrafficGB !== null
      ? calculateTrafficBilling({
          amountGB: input.usageTrafficGB,
          multiplier: input.trafficMultiplier ?? 1,
          alreadyBilled: Boolean(input.alreadyBilled),
        })
      : null;

  const actualUsageMonths = input?.actualUsageMonths;
  if (actualUsageMonths !== undefined && actualUsageMonths !== null) {
    if (typeof actualUsageMonths !== 'number' || !Number.isFinite(actualUsageMonths) || actualUsageMonths <= 0) {
      errors.push('实际使用月份必须为大于 0 的有限数字（禁止除零或负月数）。');
    }
  }

  if (planType === 'onetime') {
    // One-time traffic package: NEVER fabricate monthly validity!
    const validUsage =
      typeof actualUsageMonths === 'number' && Number.isFinite(actualUsageMonths) && actualUsageMonths > 0;
    const totalSpendForUsage = firstPayment;
    const actualMonthlyCost = validUsage ? firstPayment / actualUsageMonths : null;
    const nominalPerGB =
      typeof input?.allowanceGB === 'number' && input.allowanceGB > 0 ? firstPayment / input.allowanceGB : null;
    const expectedMonthsFromTraffic =
      typeof input?.allowanceGB === 'number' &&
      input.allowanceGB > 0 &&
      trafficBilling?.status === 'ok' &&
      trafficBilling.billedGB > 0
        ? input.allowanceGB / trafficBilling.billedGB
        : null;

    if (!input?.resetPolicy) unknownFields.push('到期与重置规则');
    if (input?.renewalKnown === false) unknownFields.push('补购/续购条件');

    return {
      calculationVersion: CALCULATION_VERSION,
      status: errors.length ? 'invalid' : 'ok',
      planType: 'onetime',
      canSortOrCompare: !errors.length && currency !== null,
      canUsePromo,
      errors,
      warnings: [
        ...warnings,
        '一次性总量包不按自然月失效，不虚构周期月均价；若标注“永久有效”，仍受服务商运营及条款限制。',
      ],
      unknownFields: Array.from(new Set(unknownFields)),
      currency,
      firstPayment,
      monthlyPayableEligible: false,
      monthlyEquivalent: null,
      totalSpendForUsage,
      actualMonthlyCost,
      unusedPrepaidCost: null,
      cyclesRequired: 1,
      coveredMonths: null,
      unusedMonths: null,
      nominalPerGB,
      expectedMonthsFromTraffic,
      trafficBilling,
      formulaSteps: [
        `一次性首付：${formatNumber(firstPayment, 2)} ${currency || ''}`.trim(),
        nominalPerGB !== null
          ? `名义每 GB 单价：${firstPayment} ÷ ${input.allowanceGB} = ${formatNumber(nominalPerGB, 4)} ${currency || ''}/GB`
          : '名义每 GB 单价：待核验（缺少有效总量）',
        actualMonthlyCost !== null
          ? `按用户假设摊销（${actualUsageMonths} 个月）：${firstPayment} ÷ ${actualUsageMonths} = ${formatNumber(actualMonthlyCost, 2)} ${currency || ''}/月（非周期月租）`
          : '按月摊销：未填有效使用月份，不虚构月均',
      ],
    };
  }

  // Recurring plan
  const periodMonths =
    typeof input?.includedMonths === 'number' && Number.isFinite(input.includedMonths) && input.includedMonths > 0
      ? input.includedMonths
      : PERIOD_MONTHS[input?.minimumPeriod] || null;

  if (!periodMonths) {
    return {
      calculationVersion: CALCULATION_VERSION,
      status: 'pending_verification',
      planType: 'recurring',
      canSortOrCompare: false,
      canUsePromo,
      errors: ['缺少有效的最低付款周期或包含月数，无法计算折算月均。'],
      warnings,
      unknownFields: Array.from(new Set([...unknownFields, '包含月数'])),
      currency,
      firstPayment,
      monthlyPayableEligible: false,
      monthlyEquivalent: null,
      totalSpendForUsage: null,
      actualMonthlyCost: null,
      unusedPrepaidCost: null,
      cyclesRequired: null,
      trafficBilling,
    };
  }

  const monthlyPayableEligible =
    typeof input?.monthlyPayableEligible === 'boolean' ? input.monthlyPayableEligible : periodMonths === 1;
  const monthlyEquivalent = firstPayment / periodMonths;

  let cyclesRequired = null;
  let coveredMonths = null;
  let unusedMonths = null;
  let totalSpendForUsage = null;
  let actualMonthlyCost = null;
  let unusedPrepaidCost = null;
  const formulaSteps = [
    `同周期月均折算：${firstPayment} ÷ ${periodMonths} = ${formatNumber(monthlyEquivalent, 2)} ${currency || ''}/月${!monthlyPayableEligible ? '（仅折算，不可单月购买）' : ''}`,
  ];

  const validUsage =
    typeof actualUsageMonths === 'number' && Number.isFinite(actualUsageMonths) && actualUsageMonths > 0;
  if (validUsage) {
    cyclesRequired = Math.ceil(actualUsageMonths / periodMonths);
    coveredMonths = cyclesRequired * periodMonths;
    unusedMonths = coveredMonths - actualUsageMonths;

    if (cyclesRequired === 1) {
      totalSpendForUsage = firstPayment;
      formulaSteps.push(`需要覆盖 ${actualUsageMonths} 个月 → 至少购 1 期（覆盖 ${coveredMonths} 个月）→ 总支出 ${formatNumber(totalSpendForUsage, 2)} ${currency || ''}`);
    } else if (typeof input?.renewalAmount === 'number' && Number.isFinite(input.renewalAmount) && input.renewalAmount >= 0) {
      totalSpendForUsage = firstPayment + (cyclesRequired - 1) * input.renewalAmount;
      formulaSteps.push(
        `需要覆盖 ${actualUsageMonths} 个月 → 需购 ${cyclesRequired} 期（首期 ${firstPayment} + 续费 ${cyclesRequired - 1} × ${input.renewalAmount}）= ${formatNumber(totalSpendForUsage, 2)} ${currency || ''}`
      );
    } else {
      unknownFields.push('后续续费金额');
      warnings.push('跨周期续费金额未确认，总支出仅以首期为准，后续期数标记待核验。');
      totalSpendForUsage = null;
      formulaSteps.push(`需要覆盖 ${actualUsageMonths} 个月 → 需购 ${cyclesRequired} 期，但续费金额未知，不外推总支出。`);
    }

    if (totalSpendForUsage !== null) {
      actualMonthlyCost = totalSpendForUsage / actualUsageMonths;
      unusedPrepaidCost = (totalSpendForUsage / coveredMonths) * unusedMonths;
      formulaSteps.push(
        `实际使用月成本：${formatNumber(totalSpendForUsage, 2)} ÷ ${actualUsageMonths} = ${formatNumber(actualMonthlyCost, 2)} ${currency || ''}/月`
      );
      if (unusedMonths > 0) {
        formulaSteps.push(
          `未使用月份（${unusedMonths} 个月）对应预付成本：${formatNumber(unusedPrepaidCost, 2)} ${currency || ''}`
        );
      }
    }
  } else if (actualUsageMonths === null || actualUsageMonths === undefined) {
    unknownFields.push('实际使用月份');
  }

  if (input?.renewalAmount === null || input?.renewalAmount === undefined) {
    if (!unknownFields.includes('续费价格')) unknownFields.push('续费价格');
  }
  if (!input?.resetPolicy) unknownFields.push('流量重置规则');
  if (!input?.rolloverPolicy) unknownFields.push('流量结转条件');

  const nominalPerGB =
    typeof input?.allowanceGB === 'number' && input.allowanceGB > 0
      ? monthlyEquivalent / input.allowanceGB
      : null;

  return {
    calculationVersion: CALCULATION_VERSION,
    status: errors.length ? 'invalid' : 'ok',
    planType: 'recurring',
    canSortOrCompare: !errors.length && currency !== null,
    canUsePromo,
    errors,
    warnings,
    unknownFields: Array.from(new Set(unknownFields)),
    currency,
    firstPayment,
    periodMonths,
    monthlyPayableEligible,
    monthlyEquivalent,
    cyclesRequired,
    coveredMonths,
    unusedMonths,
    totalSpendForUsage,
    actualMonthlyCost,
    unusedPrepaidCost,
    nominalPerGB,
    trafficBilling,
    formulaSteps,
  };
}

/**
 * Group plans strictly by currency (never mix CNY and USD unless explicit FX with date & source is supplied).
 * @param {Array<{currency: string}>} items
 */
export function groupByCurrency(items) {
  const groups = {};
  for (const item of items || []) {
    const key = item?.currency || '未标注币种';
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return groups;
}
