#!/usr/bin/env node
/**
 * Build Astro static site in:
 *   - preview:    INDEXABLE=false, PROMO_ENABLED=true  -> ./dist-preview
 *   - production: INDEXABLE=true (default), PROMO_ENABLED=true -> ./dist-production
 *   - no-promo:   INDEXABLE=true (default), PROMO_ENABLED=false -> ./dist-no-promo
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const modeArg = process.argv.find((a) => a.startsWith('--mode='));
const mode = modeArg ? modeArg.split('=')[1] : 'production';
const isPreview = mode === 'preview';
const isNoPromo = mode === 'no-promo';
const indexable = isPreview ? false : process.env.INDEXABLE !== 'false';
const promoEnabled = isNoPromo ? false : process.env.PROMO_ENABLED !== 'false';
const outDir = isPreview ? './dist-preview' : isNoPromo ? './dist-no-promo' : './dist-production';

// Generate robots.txt BEFORE Astro copies public/
fs.mkdirSync('public', { recursive: true });
const robotsProd = `User-agent: *\nAllow: /\n\nSitemap: https://vpnzhinan.com/sitemap.xml\n`;
const robotsPreview = `User-agent: *\nDisallow: /\n`;
fs.writeFileSync('public/robots.txt', indexable ? robotsProd : robotsPreview);

console.log(`[build] mode=${mode} indexable=${indexable} promoEnabled=${promoEnabled} outDir=${outDir}`);

execFileSync('./node_modules/.bin/astro', ['build'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    BUILD_MODE: mode,
    SITE_OUT_DIR: outDir,
    INDEXABLE: indexable ? 'true' : 'false',
    PROMO_ENABLED: promoEnabled ? 'true' : 'false',
  },
});

if (isPreview) {
  fs.writeFileSync(
    `${outDir}/_headers`,
    `/*\n  X-Robots-Tag: noindex, nofollow\n  X-Frame-Options: SAMEORIGIN\n  X-Content-Type-Options: nosniff\n`
  );
} else {
  // Always restore production public/robots.txt so repo default stays indexable: true
  fs.writeFileSync('public/robots.txt', robotsProd);
}

// Run independent Pagefind search index generation on active dist dir
execFileSync('node', ['scripts/search-index.mjs', `--dir=${outDir}`], {
  stdio: 'inherit',
});

if (mode === 'production') {
  fs.rmSync('./dist', { recursive: true, force: true });
  fs.cpSync(outDir, './dist', { recursive: true });
  console.log('[build] Mirrored ./dist-production -> ./dist for zero-config Cloudflare Pages default.');
}

console.log(`[build] Completed ${mode} build at ${outDir}`);
