#!/usr/bin/env node
/**
 * Safe IndexNow submission helper (defaults strictly to --dry-run!).
 * Never initiates external network calls unless BOTH --submit AND INDEXNOW_KEY are provided.
 */
import fs from 'node:fs';

const isSubmit = process.argv.includes('--submit');
const dryRun = !isSubmit || process.argv.includes('--dry-run');
const sitemapPath = 'dist-production/sitemap.xml';
const host = 'vpnzhinan.com';
const key = (process.env.INDEXNOW_KEY || '').trim();

if (!fs.existsSync(sitemapPath)) {
  console.error(`[indexnow] Missing ${sitemapPath}. Run npm run build:production first.`);
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = [...xml.matchAll(/<loc>(https:\/\/vpnzhinan\.com\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const payload = {
  host,
  key: key || '<SET_INDEXNOW_KEY_ENV>',
  keyLocation: key ? `https://${host}/${key}.txt` : `https://${host}/<INDEXNOW_KEY>.txt`,
  urlList,
};

if (dryRun) {
  console.log(`[indexnow] DRY-RUN — Ready to submit ${urlList.length} URLs for ${host}. No network request sent.`);
  console.log('[indexnow] Sample URLs:', urlList.slice(0, 5));
  process.exit(0);
}

if (!key) {
  console.error('[indexnow] ABORT: --submit requires INDEXNOW_KEY env variable and deployed verification key file.');
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});
console.log(`[indexnow] Submitted ${urlList.length} URLs -> HTTP ${res.status}`);
if (!res.ok) process.exit(1);
