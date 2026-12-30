#!/usr/bin/env node
/**
 * Release readiness gate checker (verifies all required artifacts & audit statuses).
 */
import fs from 'node:fs';

const requiredFiles = [
  'PROJECT.md', 'SITE-DNA.md', 'DATA-AUDIT.md', 'DECISIONS.md', 'BASELINE.md',
  'PROGRESS.md', 'TASKS.md', 'README.md', 'CHANGELOG.md', 'HANDOFF.md', 'ACCEPTANCE.md',
  'reports/SERP-SNAPSHOTS.json', 'reports/SERP-RESULTS.json', 'reports/COMPETITORS.json',
  'reports/ALGORITHM-EVENTS.json', 'reports/SEO-EXPERIMENTS.json', 'reports/SITE-REGISTRY.json',
  'reports/KEYWORD-OWNERSHIP.json', 'reports/KEYWORD-MASTER-SUMMARY.json', 'reports/TOPIC-CLUSTERS.json',
  'reports/PAGE-KEYWORD-MATRIX.json', 'reports/PAGE-DEPTH-MANIFEST.json', 'reports/PILLAR-MANIFEST.json',
  'reports/CONTENT-QUALITY-REPORT.json', 'reports/ORIGINAL-CONTRIBUTIONS.json', 'reports/CONTENT-FINGERPRINTS.json',
  'reports/PAGE-UPGRADE-QUEUE.json', 'reports/CROSS-SITE-AUDIT.json', 'reports/INTERNAL-LINK-GRAPH.json',
  'reports/CONTENT-GAP-REPORT.json', 'reports/SEARCH-GROWTH-REPORT.json', 'reports/SEO-AUDIT.json',
  'reports/PRIVACY-AUDIT.json', 'reports/KEYWORD-BENCHMARK-50000.json', 'reports/NAVIGATION-COVERAGE.json',
  'reports/VISUAL-REVIEW.json', 'reports/APACHE-DEPLOYMENT.md',
];

const missing = requiredFiles.filter((f) => !fs.existsSync(f));
if (missing.length) {
  console.error('[release:check] Missing deliverables:', missing);
  process.exit(1);
}

const jsonStatusChecks = [
  ['PILLAR-MANIFEST', 'reports/PILLAR-MANIFEST.json', (d) => d.status === 'PASS' && d.actualEffectiveHan >= 10000],
  ['SEO-AUDIT', 'reports/SEO-AUDIT.json', (d) => d.status === 'PASS'],
  ['PRIVACY-AUDIT', 'reports/PRIVACY-AUDIT.json', (d) => d.status === 'PASS'],
  ['KEYWORD-BENCHMARK-50000', 'reports/KEYWORD-BENCHMARK-50000.json', (d) => d.overallStatus === 'PASS'],
  ['NAVIGATION-COVERAGE', 'reports/NAVIGATION-COVERAGE.json', (d) => d.status === 'PASS' && d.foundUniqueTopicsOnHome === 24],
  ['VISUAL-REVIEW', 'reports/VISUAL-REVIEW.json', (d) => d.overallStatus === 'PASS'],
  ['SEARCH-GROWTH-REPORT', 'reports/SEARCH-GROWTH-REPORT.json', (d) => d.overallStatus === 'PASS' && d.scheduleStatus === 'DISABLED_NOT_AUTHORIZED'],
];

let failed = 0;
for (const [label, file, fn] of jsonStatusChecks) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ok = fn(data);
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`);
  if (!ok) failed++;
}

if (failed > 0) process.exit(1);
console.log(`[release:check] All ${requiredFiles.length} deliverables present and ${jsonStatusChecks.length} automated gates PASSED.`);
