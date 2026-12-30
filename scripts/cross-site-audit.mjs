#!/usr/bin/env node
/**
 * Cross-site deduplication CLI (supports --compare-dir=<authorized_sibling_exports>).
 * When no authorized sibling bodies are supplied, honestly records NOT_RUN.
 */
import fs from 'node:fs';
import path from 'node:path';
import { paragraphHashes, charShingles, jaccardSimilarity, tfidfCosine } from './lib/similarity.mjs';

const arg = process.argv.find((a) => a.startsWith('--compare-dir='));
const compareDir = arg ? arg.split('=')[1] : null;
const thresholds = { shingleNgramJaccardMax: 0.25, tfidfCosineMax: 0.35 };

if (!compareDir || !fs.existsSync(compareDir)) {
  const report = {
    status: 'NOT_RUN',
    checkedAt: new Date().toISOString().slice(0, 10),
    reason: '未提供获授权的其他 8 个站点正文导出目录（使用 --compare-dir=<dir> 触发实算），禁止假定跨站查重已通过。',
    thresholdsPlanned: thresholds,
    registryCount: 9,
  };
  fs.mkdirSync('reports', { recursive: true });
  fs.writeFileSync('reports/CROSS-SITE-AUDIT.json', JSON.stringify(report, null, 2));
  console.log('[cross-site:audit] NOT_RUN (no --compare-dir provided). Adapter ready.');
  process.exit(0);
}

// Execute real comparison when authorized sibling directory is supplied
const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';
const readTxt = (p) => fs.readFileSync(p, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, '\n');

const ourFiles = fs.readdirSync(distDir, { recursive: true }).filter((f) => String(f).endsWith('.html')).slice(0, 100);
const sibFiles = fs.readdirSync(compareDir).filter((f) => /\.(md|txt|html)$/i.test(f));
const findings = [];

for (const sf of sibFiles) {
  const sText = readTxt(path.join(compareDir, sf));
  const sParas = paragraphHashes(sText.split(/\n+/));
  const sShing = charShingles(sText, 4);
  for (const ofile of ourFiles) {
    const oText = readTxt(path.join(distDir, String(ofile)));
    const oParas = paragraphHashes(oText.split(/\n+/));
    let exactParaDup = 0;
    for (const h of oParas.keys()) if (sParas.has(h)) exactParaDup++;
    const jac = jaccardSimilarity(charShingles(oText, 4), sShing);
    const cos = tfidfCosine(oText, sText, 2);
    if (exactParaDup > 0 || jac > thresholds.shingleNgramJaccardMax || cos > thresholds.tfidfCosineMax) {
      findings.push({ siblingFile: sf, ourPage: String(ofile), exactParaDup, jaccard4: Number(jac.toFixed(4)), tfidfCosine: Number(cos.toFixed(4)) });
    }
  }
}

const report = {
  status: findings.length === 0 ? 'PASS' : 'FAIL',
  checkedAt: new Date().toISOString().slice(0, 10),
  thresholds,
  ourPagesScanned: ourFiles.length,
  siblingFilesScanned: sibFiles.length,
  findingsCount: findings.length,
  findings,
};
fs.writeFileSync('reports/CROSS-SITE-AUDIT.json', JSON.stringify(report, null, 2));
console.log(`[cross-site:audit] ${report.status} — Scanned ${ourFiles.length} vs ${sibFiles.length}, findings=${findings.length}`);
if (findings.length) process.exit(1);
