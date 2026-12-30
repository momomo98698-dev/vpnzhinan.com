#!/usr/bin/env node
/**
 * Clean lightweight source-only delivery ZIP:
 * 1. Deletes ALL stale ZIPs in private-release/ first (prevents nested bloat).
 * 2. Creates private-release/vpnzhinan-com-v1.1-src.zip strictly excluding
 *    the ENTIRE private/ directory, node_modules/, dist*, .astro/, .git/,
 *    private-release/, screenshots/, logs, env files, and nested zips.
 *    Restorable via: npm install && npm run build
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const outDir = 'private-release';
fs.mkdirSync(outDir, { recursive: true });

for (const f of fs.readdirSync(outDir)) {
  if (f.endsWith('.zip')) {
    fs.unlinkSync(path.join(outDir, f));
    console.log(`[package:private] Removed stale archive: ${f}`);
  }
}

const zipPath = path.join(outDir, 'vpnzhinan-com-v1.1-src.zip');
const excludes = [
  'private/*',
  'private',
  'node_modules/*',
  '*/node_modules/*',
  'dist/*',
  'dist-preview/*',
  'dist-production/*',
  'dist-no-promo/*',
  '.astro/*',
  '.git/*',
  'private-release/*',
  'screenshots/*',
  'test-results/*',
  'playwright-report/*',
  '*.DS_Store',
  '*/*.DS_Store',
  '*.log',
  '*.zip',
  '.env',
  '.env.*',
];

const args = ['-r', '-q', zipPath, '.'];
for (const ex of excludes) {
  args.push('-x', ex);
}

execFileSync('zip', args, { stdio: 'inherit' });
const sizeMB = (fs.statSync(zipPath).size / (1024 * 1024)).toFixed(2);
console.log(`[package:private] Created ${zipPath} (${sizeMB} MB) — private/ strictly excluded.`);
