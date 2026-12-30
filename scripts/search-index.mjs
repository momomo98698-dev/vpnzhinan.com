#!/usr/bin/env node
/**
 * Generate a single clean Pagefind static search index from built dist directory.
 * Excludes navigation chrome (via data-pagefind-ignore), /search/, /404.html, and private drafts.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const dirArg = process.argv.find((a) => a.startsWith('--dir='));
const targetDir = dirArg
  ? dirArg.split('=')[1]
  : fs.existsSync('dist-production')
  ? 'dist-production'
  : 'dist-preview';

if (!fs.existsSync(targetDir)) {
  console.error(`[search:index] Directory not found: ${targetDir}. Run build first.`);
  process.exit(1);
}

execFileSync(
  './node_modules/.bin/pagefind',
  ['--site', targetDir, '--exclude-selectors', 'header,footer,.side-toc,.promo-card,.breadcrumbs'],
  { stdio: 'inherit' }
);

const pfDir = `${targetDir}/pagefind`;
const exists = fs.existsSync(`${pfDir}/pagefind.js`);
if (!exists) {
  console.error('[search:index] pagefind.js was not generated!');
  process.exit(1);
}

// Quick entry count report
let entryCount = null;
const entryFile = `${pfDir}/pagefind-entry.json`;
if (fs.existsSync(entryFile)) {
  const entry = JSON.parse(fs.readFileSync(entryFile, 'utf8'));
  const langs = Object.values(entry.languages || {});
  entryCount = langs.reduce((acc, l) => acc + (l.page_count || 0), 0);
}
console.log(`[search:index] Indexed ${targetDir} successfully. Page count: ${entryCount ?? 'unknown'}`);
