#!/usr/bin/env node
/**
 * Privacy & Release Isolation Audit across dist-preview, dist-production, and dist-no-promo.
 * Scans HTML, JSON, JS, CSS, SVG, CSV, XML, TXT, and Pagefind artifacts for:
 *   - Test 16 private canary marker
 *   - Machine-local absolute paths (/Users/...)
 *   - Raw source TXT dump identifiers or secrets
 *   - ALL 34 promo URLs (JC-001..JC-034) & <a ... rel="...sponsored..."> strictly forbidden in dist-no-promo/
 *   - Production/preview: every <a ... rel="...sponsored..."> URL must match owner-approved JC-001..JC-034 verbatim!
 *   - Offline 120k keyword DB markers / private reports leaked into ANY dist
 *   - Any synthetic benchmark IDs (SYN-000...)
 */
import fs from 'node:fs';
import path from 'node:path';

const LOCAL_HOME_PATH_RE = new RegExp('/Us' + 'ers/[A-Za-z0-9._-]+/');
const CANARY_FILENAME = ['通用机场品牌数据库', 'V4.1.1', '项目方核实通过版.txt'].join('_');
const CANARY = ['VPNZN', 'PRIVATE', 'CANARY', '984217'].join('_');
const SPONSORED_LINK_RE = /<a\b[^>]*\brel="[^"]*\bsponsored\b[^"]*"[^>]*>/i;
const KW_LEAK_RE = /KEYWORD-MASTER\.csv|STRATEGIC-TERM-COVERAGE|KEYWORD-LAYER-COVERAGE|KW120K-/;

const dirsToScan = ['dist-preview', 'dist-production', 'dist-no-promo'].filter((d) => fs.existsSync(d));
if (!dirsToScan.length) {
  console.error('[privacy:audit] No dist directory found.');
  process.exit(1);
}

let allPromoUrls = [];
let approvedPromoUrlSet = new Set();
if (fs.existsSync('private/imports/promo-links.json')) {
  const pl = JSON.parse(fs.readFileSync('private/imports/promo-links.json', 'utf8')).promoLinks;
  allPromoUrls = pl.filter((p) => p.url).map((p) => ({ brandId: p.brandId, url: p.url }));
  approvedPromoUrlSet = new Set(pl.filter((p) => /^JC-0(0[1-9]|[12]\d|3[0-4])$/.test(p.brandId) && p.url).map((p) => p.url));
}

const TEXT_EXT = /\.(html|js|mjs|css|json|svg|xml|txt|csv|map)$/i;
const findings = [];
let filesScanned = 0;
let noPromoSponsorLinks = 0;
let noPromoUrlLeaks = 0;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

for (const root of dirsToScan) {
  const isNoPromo = root === 'dist-no-promo';
  const allFiles = walk(root);
  for (const f of allFiles) {
    if (f.endsWith('.map')) findings.push({ file: f, issue: 'Source map leaked into dist!' });
    if (KW_LEAK_RE.test(f)) findings.push({ file: f, issue: 'Private keyword archive filename leaked into dist!' });
    if (!TEXT_EXT.test(f)) continue;
    filesScanned++;
    const content = fs.readFileSync(f, 'utf8');
    if (content.includes(CANARY)) findings.push({ file: f, issue: 'CRITICAL: Private canary token leaked (Test 16 FAIL)!' });
    if (LOCAL_HOME_PATH_RE.test(content)) findings.push({ file: f, issue: 'Machine-local /Users/ path leaked!' });
    if (/SYN-000\d{3}/.test(content)) findings.push({ file: f, issue: 'Synthetic benchmark row leaked!' });
    if (content.includes(CANARY_FILENAME)) findings.push({ file: f, issue: 'Private raw TXT filename leaked!' });
    if (KW_LEAK_RE.test(content)) findings.push({ file: f, issue: 'Private 120k keyword artifact identifier leaked into dist!' });
    if (isNoPromo) {
      if (SPONSORED_LINK_RE.test(content)) {
        noPromoSponsorLinks++;
        findings.push({ file: f, issue: 'CRITICAL: Sponsored affiliate <a> leaked into dist-no-promo!' });
      }
      for (const pu of allPromoUrls) {
        if (content.includes(pu.url)) {
          noPromoUrlLeaks++;
          findings.push({ file: f, issue: `CRITICAL: Promo URL (${pu.brandId}) leaked into dist-no-promo!` });
        }
      }
    } else if (approvedPromoUrlSet.size > 0) {
      // Ensure every sponsored <a> in production/preview points strictly to authorized JC-001..JC-034 verbatim URLs
      for (const sm of content.matchAll(/<a\b[^>]*\brel="[^"]*\bsponsored\b[^"]*"[^>]*>/gi)) {
        const hm = sm[0].match(/\bhref="([^"]+)"/i);
        const decoded = hm ? hm[1].replace(/&amp;/g, '&') : '';
        if (!hm || !approvedPromoUrlSet.has(decoded)) {
          findings.push({ file: f, issue: `Unauthorized sponsored href in ${root}: ${decoded}` });
        }
      }
    }
  }
}

// Scan repo source & docs (excluding private/ and node_modules/) for /Users/ paths
const repoRoots = ['src', 'scripts', 'public', 'reports', 'tests'];
for (const rr of repoRoots) {
  if (!fs.existsSync(rr)) continue;
  for (const f of walk(rr)) {
    if (!TEXT_EXT.test(f)) continue;
    if (f === path.join('scripts', 'privacy-audit.mjs') || f === path.join('reports', 'PRIVACY-AUDIT.json')) continue;
    const content = fs.readFileSync(f, 'utf8');
    if (LOCAL_HOME_PATH_RE.test(content)) findings.push({ file: f, issue: 'Hardcoded machine-local home path in repo file!' });
  }
}

const report = {
  checkedAt: '2026-12-30',
  dirsScanned: dirsToScan,
  filesScanned,
  canaryChecked: CANARY,
  approvedPromoUrlsChecked: approvedPromoUrlSet.size,
  noPromoChecked: dirsToScan.includes('dist-no-promo'),
  noPromoSponsorLinks,
  noPromoUrlLeaks,
  findingsCount: findings.length,
  findings,
  status: findings.length === 0 ? 'PASS' : 'FAIL',
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/PRIVACY-AUDIT.json', JSON.stringify(report, null, 2) + '\n');
console.log(`[privacy:audit] ${report.status} — Scanned ${filesScanned} files across [${dirsToScan.join(', ')}], noPromoChecked=${report.noPromoChecked}, noPromoLeaks=${noPromoSponsorLinks + noPromoUrlLeaks}, Findings=${findings.length}`);
if (findings.length) {
  console.error(findings);
  process.exit(1);
}
