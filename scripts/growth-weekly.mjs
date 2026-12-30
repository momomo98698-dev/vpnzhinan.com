#!/usr/bin/env node
/**
 * Manual offline weekly growth audit workflow (scheduling DISABLED by policy).
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const steps = [
  { name: 'validate_brand_db', cmd: ['node', 'scripts/validate-data.mjs'] },
  { name: 'recalculate_research', cmd: ['node', 'scripts/recalculate-research.mjs'] },
  { name: 'serp_diff', cmd: ['node', 'scripts/serp-diff.mjs'] },
  { name: 'keywords_cluster', cmd: ['node', 'scripts/keywords-cluster.mjs'] },
];

const results = [];
for (const s of steps) {
  try {
    execFileSync(s.cmd[0], s.cmd.slice(1), { stdio: 'inherit' });
    results.push({ step: s.name, status: 'PASS' });
  } catch (err) {
    results.push({ step: s.name, status: 'FAIL', error: String(err.message) });
  }
}

const report = {
  executedAt: new Date().toISOString().slice(0, 10),
  executionMode: 'manual_local_run',
  scheduleStatus: 'DISABLED_NOT_AUTHORIZED',
  externalNetworkCalls: 0,
  gscDataStatus: 'NOT_CONNECTED_TEMPLATE_ONLY',
  bingDataStatus: 'NOT_CONNECTED_TEMPLATE_ONLY',
  impressions: null,
  clicks: null,
  ctr: null,
  averagePosition: null,
  steps: results,
  overallStatus: results.every((r) => r.status === 'PASS') ? 'PASS' : 'FAIL',
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/SEARCH-GROWTH-REPORT.json', JSON.stringify(report, null, 2));
console.log(`[growth:weekly] Manual run complete (${report.overallStatus}). Scheduling remains DISABLED.`);
if (report.overallStatus !== 'PASS') process.exit(1);
