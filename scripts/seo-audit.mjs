#!/usr/bin/env node
/**
 * Full technical SEO/GEO/AEO audit on built production dist.
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';
const isProd = distDir === 'dist-production';

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_astro' || entry.name === 'pagefind') continue;
      walkHtml(full, out);
    } else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const files = walkHtml(distDir);
const titles = new Map();
const issues = [];
const pageChecks = [];

for (const f of files) {
  const rel = path.relative(distDir, f).replace(/\\/g, '/');
  const urlPath = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');

  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  const robots = (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] || '';
  const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || '';
  const h1s = html.match(/<h1\b[^>]*>/gi) || [];
  const jsonLds = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];

  if (!title) issues.push(`${urlPath}: missing <title>`);
  if (!desc) issues.push(`${urlPath}: missing meta description`);
  if (h1s.length !== 1) issues.push(`${urlPath}: expected 1 <h1>, got ${h1s.length}`);
  if (urlPath !== '/404.html' && !canonical.startsWith('https://vpnzhinan.com/')) issues.push(`${urlPath}: invalid canonical ${canonical}`);
  if (titles.has(title)) issues.push(`${urlPath}: duplicate title with ${titles.get(title)}`);
  else titles.set(title, urlPath);

  if (isProd) {
    if (urlPath === '/search/' || urlPath === '/404.html') {
      if (!robots.includes('noindex')) issues.push(`${urlPath}: MUST emit noindex`);
    } else if (!robots.includes('index, follow')) {
      issues.push(`${urlPath}: production public page MUST emit index, follow (got ${robots})`);
    }
  }

  let validSchemas = 0;
  for (const m of jsonLds) {
    try { JSON.parse(m[1]); validSchemas++; }
    catch { issues.push(`${urlPath}: invalid JSON-LD block`); }
  }

  // Check explicit width/height on <img>
  const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
  for (const im of imgs) {
    if (!/\bwidth=/.test(im[1]) || !/\bheight=/.test(im[1])) issues.push(`${urlPath}: <img> missing explicit width/height`);
  }

  pageChecks.push({ urlPath, title, robots, canonical, h1Count: h1s.length, validSchemas });
}

// Check robots.txt, sitemap.xml, _headers
const robotsTxt = fs.existsSync(path.join(distDir, 'robots.txt')) ? fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8') : '';
const sitemapXml = fs.existsSync(path.join(distDir, 'sitemap.xml')) ? fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8') : '';
const headersTxt = fs.existsSync(path.join(distDir, '_headers')) ? fs.readFileSync(path.join(distDir, '_headers'), 'utf8') : '';

if (isProd) {
  if (!robotsTxt.includes('Allow: /') || !robotsTxt.includes('Sitemap: https://vpnzhinan.com/sitemap.xml')) {
    issues.push('robots.txt missing Allow: / or Sitemap URL');
  }
  if (sitemapXml.includes('/search/') || sitemapXml.includes('/404.html')) {
    issues.push('sitemap.xml leaked /search/ or /404.html');
  }
  if (!sitemapXml.includes('<lastmod>')) {
    issues.push('sitemap.xml missing per-URL <lastmod>');
  }
  const activeHeaderLines = headersTxt.split(/\r?\n/).filter((l) => !l.trim().startsWith('#')).join('\n');
  if (/X-Robots-Tag:\s*noindex/i.test(activeHeaderLines)) {
    issues.push('production _headers MUST NOT contain X-Robots-Tag: noindex');
  }
}

const sitemapUrls = (sitemapXml.match(/<loc>/g) || []).length;
const report = {
  checkedAt: '2026-12-30',
  distDir,
  isProd,
  htmlPagesChecked: files.length,
  sitemapUrlCount: sitemapUrls,
  issuesCount: issues.length,
  issues,
  status: issues.length === 0 ? 'PASS' : 'FAIL',
  pages: pageChecks,
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/SEO-AUDIT.json', JSON.stringify(report, null, 2));
console.log(`[seo:audit] ${report.status} — Pages=${files.length}, SitemapURLs=${sitemapUrls}, Issues=${issues.length}`);
if (issues.length) {
  console.error(issues.join('\n'));
  process.exit(1);
}
