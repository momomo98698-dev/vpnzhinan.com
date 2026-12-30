#!/usr/bin/env node
/**
 * Count effective unique Unicode Han characters in built HTML (excluding nav, footer,
 * TOC, tables, code, ads, FAQ, SourceBox, scripts, styles, and duplicate paragraphs),
 * and audit all built pages for unparsed markdown `**`, duplicate `<h2>`, and unique `<h1>`.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const countOnly = process.argv.includes('--count-only');
const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';

function stripTagsAndNoise(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<table[\s\S]*?<\/table>/gi, ' ')
    .replace(/<code[\s\S]*?<\/code>/gi, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function countUniqueHanFromProse(innerHtml) {
  const cleaned = stripTagsAndNoise(innerHtml);
  // Extract paragraph/heading/list text and deduplicate identical blocks
  const blocks = [];
  const blockRe = /<(p|h2|h3|h4|li)[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  const seen = new Set();
  let dupCount = 0;
  while ((m = blockRe.exec(cleaned)) !== null) {
    const plain = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!plain) continue;
    const h = crypto.createHash('sha1').update(plain).digest('hex');
    if (seen.has(h)) {
      dupCount++;
      continue;
    }
    seen.add(h);
    blocks.push(plain);
  }
  const fullText = blocks.join('');
  const hanMatches = fullText.match(/[\u4e00-\u9fff]/g) || [];
  return { hanCount: hanMatches.length, blockCount: blocks.length, duplicateBlocksExcluded: dupCount, blocks };
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_astro' || entry.name === 'pagefind') continue;
      walkHtml(full, out);
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

if (!fs.existsSync(distDir)) {
  console.error(`[content:audit] Built dir not found: ${distDir}`);
  process.exit(1);
}

// 1. Pillar guide exact Han count
const pillarPath = path.join(distDir, 'guide/how-to-choose-vpn/index.html');
const pillarHtml = fs.readFileSync(pillarPath, 'utf8');
const proseMatch = pillarHtml.match(/<div id="pillar-prose">([\s\S]*?)<\/div>\s*<section/);
if (!proseMatch) {
  console.error('[content:audit] Could not locate #pillar-prose container!');
  process.exit(1);
}
const pillarStats = countUniqueHanFromProse(proseMatch[1]);
const pillarPass = pillarStats.hanCount >= 10000;

const pillarManifest = {
  url: '/guide/how-to-choose-vpn/',
  targetHan: 12000,
  minAcceptanceHan: 10000,
  actualEffectiveHan: pillarStats.hanCount,
  uniqueBlocks: pillarStats.blockCount,
  duplicateBlocksExcluded: pillarStats.duplicateBlocksExcluded,
  exclusions: ['header/nav', 'footer', 'side-toc', 'table', 'code/pre', 'svg', 'faq', 'source-box', 'duplicate-paragraphs'],
  status: pillarPass ? 'PASS' : 'FAIL',
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/PILLAR-MANIFEST.json', JSON.stringify(pillarManifest, null, 2));
console.log(`[content:count] Pillar effective Han chars: ${pillarStats.hanCount} (min 10000) -> ${pillarManifest.status}`);

if (countOnly) {
  if (!pillarPass) process.exit(1);
  process.exit(0);
}

// 2. Full site quality & fingerprint scan
const files = walkHtml(distDir);
const pageReports = [];
const fingerprints = [];
let errors = 0;

for (const f of files) {
  const relUrl = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainMatch ? mainMatch[1] : html;
  const textNoTags = stripTagsAndNoise(mainHtml).replace(/<[^>]+>/g, ' ');

  const unparsedBold = (textNoTags.match(/\*\*/g) || []).length;
  const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
  const h2s = [...mainHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  );
  const dupH2 = h2s.length - new Set(h2s).size;
  const hanCount = (textNoTags.match(/[\u4e00-\u9fff]/g) || []).length;
  const hash = crypto.createHash('sha256').update(textNoTags.replace(/\s+/g, ' ').trim()).digest('hex');

  const ok = unparsedBold === 0 && h1Count === 1 && dupH2 === 0;
  if (!ok) errors++;

  pageReports.push({ url: relUrl, h1Count, h2Count: h2s.length, dupH2, unparsedBold, mainHanCount: hanCount, status: ok ? 'PASS' : 'FAIL' });
  fingerprints.push({ url: relUrl, sha256: hash, hanCount });
}

fs.writeFileSync('reports/CONTENT-QUALITY-REPORT.json', JSON.stringify({
  checkedAt: '2026-12-30',
  distDir,
  totalHtmlFiles: files.length,
  errorPages: errors,
  pillarPass,
  pages: pageReports,
}, null, 2));
fs.writeFileSync('reports/CONTENT-FINGERPRINTS.json', JSON.stringify({ checkedAt: '2026-12-30', fingerprints }, null, 2));

console.log(`[content:audit] Checked ${files.length} HTML files. Errors=${errors}, PillarHan=${pillarStats.hanCount}`);
if (errors > 0 || !pillarPass) process.exit(1);
