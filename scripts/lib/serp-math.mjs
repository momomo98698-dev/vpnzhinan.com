/**
 * Pure SERP comparison utilities shared by scripts/serp-diff.mjs and unit tests.
 * Rules:
 * - Same host multiple URLs on same query => 1 query hit, all URLs retained.
 * - Civil aviation "机场" (airport) results flagged ambiguous and excluded from proxy industry stats.
 * - TopK turnover = 1 - |shared canonical URLs| / K ONLY when BOTH snapshots are complete with K valid unique URLs.
 * - Rank delta = oldRank - newRank ONLY when snapshots match market/language/device/source/depth and both succeeded.
 * - Partial snapshot (e.g. 8/10 results) retains 8 rows and NEVER infers Top10 exits.
 */

const AVIATION_PATTERNS = /航班|航站楼|登机|民航|机场大巴|首都国际机场|白云机场|浦东机场|桃园机场|值机|行李托运|airport\s+terminal|flight/i;

export function filterAndNormalizeSerpResults(results = []) {
  const hostSeen = new Set();
  const industryUrls = [];
  const ambiguous = [];

  for (const r of results) {
    const text = `${r.title || ''} ${r.snippet || ''}`;
    const isAviation = r.ambiguityFlag === 'AVIATION_AIRPORT' || AVIATION_PATTERNS.test(text);
    if (isAviation) {
      ambiguous.push({ ...r, ambiguityFlag: 'AVIATION_AIRPORT', includedInIndustryStats: false });
      continue;
    }
    const host = (r.host || safeHost(r.canonicalUrl || r.rawUrl) || '').toLowerCase();
    const isFirstHostHit = !hostSeen.has(host);
    if (host) hostSeen.add(host);
    industryUrls.push({
      ...r,
      host,
      queryHitCounted: isFirstHostHit,
      includedInIndustryStats: true,
    });
  }

  return {
    totalRows: results.length,
    industryRows: industryUrls,
    industryUrlCount: industryUrls.length,
    uniqueQueryHostHits: hostSeen.size,
    ambiguousExcluded: ambiguous,
  };
}

function safeHost(u) {
  try { return new URL(u).hostname; } catch { return ''; }
}

export function isComparableSnapshot(oldSnap, newSnap) {
  if (!oldSnap || !newSnap) return false;
  if (oldSnap.completeness !== 'COMPLETE' || newSnap.completeness !== 'COMPLETE') return false;
  return (
    oldSnap.engine === newSnap.engine &&
    oldSnap.requestedMarket === newSnap.requestedMarket &&
    oldSnap.language === newSnap.language &&
    oldSnap.device === newSnap.device &&
    oldSnap.source === newSnap.source &&
    oldSnap.targetDepth === newSnap.targetDepth
  );
}

export function computeTopKTurnover(oldSnap, newSnap, k = 10) {
  if (!isComparableSnapshot(oldSnap, newSnap)) {
    return { turnover: null, comparable: false, reason: '快照市场/设备/语言/来源/深度或完整性不一致，不可计算 TopK 更替率' };
  }
  const oldSet = new Set((oldSnap.canonicalUrls || []).slice(0, k));
  const newSet = new Set((newSnap.canonicalUrls || []).slice(0, k));
  if (oldSet.size < k || newSet.size < k) {
    return {
      turnover: null,
      comparable: false,
      reason: `样本不足 K=${k}（旧=${oldSet.size}, 新=${newSet.size}），禁止推断完整 Top${k} 退出`,
    };
  }
  let shared = 0;
  for (const url of oldSet) if (newSet.has(url)) shared++;
  return {
    turnover: 1 - shared / k,
    sharedCount: shared,
    k,
    comparable: true,
    reason: null,
  };
}

export function computeRankDelta(oldSnap, newSnap, oldRank, newRank) {
  if (!isComparableSnapshot(oldSnap, newSnap)) return null;
  if (typeof oldRank !== 'number' || typeof newRank !== 'number') return null;
  if (!Number.isFinite(oldRank) || !Number.isFinite(newRank)) return null;
  return oldRank - newRank;
}

export function computeResearchSuccessRate(runs = { success: 0, failed: 0, notRun: 0 }) {
  const executed = (runs.success || 0) + (runs.failed || 0);
  if (executed <= 0) return { successRate: null, executed: 0, notRun: runs.notRun || 0, status: 'unknown' };
  return {
    successRate: runs.success / executed,
    percentLabel: `${((runs.success / executed) * 100).toFixed(0)}%`,
    executed,
    success: runs.success,
    failed: runs.failed,
    notRun: runs.notRun || 0,
    status: 'ok',
  };
}
