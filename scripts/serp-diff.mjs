#!/usr/bin/env node
/**
 * Compare SERP snapshots honestly (blocks cross-market / incomplete comparisons).
 */
import fs from 'node:fs';
import { computeTopKTurnover, filterAndNormalizeSerpResults } from './lib/serp-math.mjs';

const snapData = JSON.parse(fs.readFileSync('private/serp/serp-snapshots.json', 'utf8'));
const resData = JSON.parse(fs.readFileSync('private/serp/serp-results.json', 'utf8'));

const filtered = filterAndNormalizeSerpResults(resData.results);
const blocked = snapData.snapshots.filter((s) => s.completeness === 'BLOCKED').length;
const notRun = snapData.snapshots.filter((s) => s.completeness === 'NOT_RUN').length;
const complete = snapData.snapshots.filter((s) => s.completeness === 'COMPLETE');

const report = {
  checkedAt: new Date().toISOString().slice(0, 10),
  snapshotCounts: { total: snapData.snapshots.length, complete: complete.length, blocked, notRun },
  topKTurnoverComparable: complete.length >= 2,
  topKTurnoverResult:
    complete.length >= 2
      ? computeTopKTurnover(complete[0], complete[1], 10)
      : { turnover: null, reason: '尚无两期同市场/同设备/同语言的完整 Top10 快照，不可计算更替率。' },
  reviewedReferenceSummary: {
    industryRows: filtered.industryUrlCount,
    uniqueHosts: filtered.uniqueQueryHostHits,
    ambiguousAviationExcluded: filtered.ambiguousExcluded.length,
  },
};

fs.writeFileSync('reports/SERP-DIFF-REPORT.json', JSON.stringify(report, null, 2));
console.log('[serp:diff] Report written:', JSON.stringify(report.snapshotCounts), '| turnover:', report.topKTurnoverResult.turnover);
