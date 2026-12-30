#!/usr/bin/env node
/**
 * V4.3-Strict Full-Site Hard Gate Auditor
 * Computes EXACT rendered visible-prose Han count (excluding nav, header, footer,
 * side-toc, tables, code, pre, svg, source-box, breadcrumbs, duplicate blocks),
 * checks:
 *   - Per-group minimum Han floors (>=10,000 pillar, >=2,200 S/A hubs, >=900 topics/guides/research)
 *   - crossPageDuplicateParagraphs === 0
 *   - CJK 5-gram Jaccard >= 0.80 pairs === 0
 *   - <title> length <= 65 chars, 0 dup titles, 0 dup descriptions
 *   - unparsedBold === 0, dupH2 === 0, single <h1>
 *   - FAQPage JSON-LD vs visible DOM exact sync
 *   - Max click depth from / (header + home + footer)
 *   - Constant table columns check
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';

// Group assignments & hard V4.3-Strict floors
const GROUP_FLOORS = {
  '/guide/how-to-choose-vpn/': { group: 'PILLAR', minHan: 10000 },
  // S/A Core commercial & decision hubs >= 2,200 effective Han chars
  '/vpn/': { group: 'SA_HUB', minHan: 2200 },
  '/airport/': { group: 'SA_HUB', minHan: 2200 },
  '/vpn-vs-airport/': { group: 'SA_HUB', minHan: 2200 },
  '/free-vs-paid/': { group: 'SA_HUB', minHan: 2200 },
  '/pricing/': { group: 'SA_HUB', minHan: 2200 },
  '/billing/': { group: 'SA_HUB', minHan: 2200 },
  '/methodology/': { group: 'SA_HUB', minHan: 2200 },
  '/use/light/': { group: 'SA_HUB', minHan: 2200 },
  '/learn/vpn/': { group: 'SA_HUB', minHan: 2200 },
  '/learn/proxy/': { group: 'SA_HUB', minHan: 2200 },
  '/clients/': { group: 'SA_HUB', minHan: 2200 },
  '/research/usage-cost/': { group: 'SA_HUB', minHan: 2200 },
  // Topics / guides / knowledge / troubleshooting / research >= 900 effective Han chars
  '/refund/': { group: 'TOPIC', minHan: 900 },
  '/use/public-wifi/': { group: 'TOPIC', minHan: 900 },
  '/use/work/': { group: 'TOPIC', minHan: 900 },
  '/use/meeting/': { group: 'TOPIC', minHan: 900 },
  '/use/devices/': { group: 'TOPIC', minHan: 900 },
  '/use/mobile/': { group: 'TOPIC', minHan: 900 },
  '/use/home/': { group: 'TOPIC', minHan: 900 },
  '/use/travel/': { group: 'TOPIC', minHan: 900 },
  '/learn/split/': { group: 'TOPIC', minHan: 900 },
  '/learn/privacy/': { group: 'TOPIC', minHan: 900 },
  '/learn/audit/': { group: 'TOPIC', minHan: 900 },
  '/help/connect/': { group: 'TOPIC', minHan: 900 },
  '/learn/speed/': { group: 'TOPIC', minHan: 900 },
  '/research/': { group: 'TOPIC', minHan: 900 },
  // 9 newly added high-intent knowledge & platform sub-hubs >= 900 effective Han chars
  '/learn/protocols/': { group: 'TOPIC', minHan: 900 },
  '/learn/dns-leak/': { group: 'TOPIC', minHan: 900 },
  '/learn/bandwidth-multiplier/': { group: 'TOPIC', minHan: 900 },
  '/help/import-subscription/': { group: 'TOPIC', minHan: 900 },
  '/clients/windows/': { group: 'TOPIC', minHan: 900 },
  '/clients/macos/': { group: 'TOPIC', minHan: 900 },
  '/clients/android/': { group: 'TOPIC', minHan: 900 },
  '/clients/ios/': { group: 'TOPIC', minHan: 900 },
  '/clients/linux/': { group: 'TOPIC', minHan: 900 },
  '/clients/openwrt/': { group: 'TOPIC', minHan: 900 },
  // Entity profiles (real field tables + differentiated解读, exempt from filler floor)
  '/brands/guangsuyun/': { group: 'ENTITY', minHan: 0 },
  '/brands/': { group: 'AGG', minHan: 550 },
  '/tools/': { group: 'AGG', minHan: 550 },
  // Home, tools, system pages (exempt from longform floor)
  '/': { group: 'HOME', minHan: 0 },
  '/tools/chooser/': { group: 'TOOL_SYS', minHan: 0 },
  '/tools/cost/': { group: 'TOOL_SYS', minHan: 0 },
  '/search/': { group: 'TOOL_SYS', minHan: 0 },
  '/about/': { group: 'TOOL_SYS', minHan: 0 },
  '/disclosure/': { group: 'TOOL_SYS', minHan: 0 },
  '/privacy/': { group: 'TOOL_SYS', minHan: 0 },
  '/contact/': { group: 'TOOL_SYS', minHan: 0 },
  '/sitemap/': { group: 'TOOL_SYS', minHan: 0 },
  '/404.html': { group: 'TOOL_SYS', minHan: 0 },
};

function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '_astro' || e.name === 'pagefind') continue;
      walkHtml(p, out);
    } else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function stripNonProse(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<section[^>]*class="source-box"[\s\S]*?<\/section>/gi, ' ')
    .replace(/<table[\s\S]*?<\/table>/gi, ' ')
    .replace(/<code[\s\S]*?<\/code>/gi, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<div[^>]*class="obs-panel"[\s\S]*?<\/div>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function extractProseStats(html) {
  // Prefer <article>, else <main>
  const articleM = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const scope = articleM ? articleM[1] : mainM ? mainM[1] : html;
  const cleaned = stripNonProse(scope);

  // Also exclude FAQ section from unique prose double-count if needed, keep distinct paragraphs
  const blockRe = /<(p|li|h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/gi;
  const seen = new Set();
  const paragraphs = [];
  let m;
  while ((m = blockRe.exec(cleaned)) !== null) {
    const plain = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!plain) continue;
    const h = crypto.createHash('sha1').update(plain).digest('hex');
    if (seen.has(h)) continue;
    seen.add(h);
    paragraphs.push({ tag: m[1].toLowerCase(), text: plain, hash: h });
  }
  const hanCount = (paragraphs.map((p) => p.text).join('').match(/[\u4e00-\u9fff]/g) || []).length;
  const fullPlain = paragraphs.map((p) => p.text).join('');
  return { hanCount, paragraphs, fullPlain };
}

function shingles5(str) {
  const clean = str.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
  const s = new Set();
  for (let i = 0; i <= clean.length - 5; i++) s.add(clean.slice(i, i + 5));
  return s;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const v of a) if (b.has(v)) inter++;
  return inter / (a.size + b.size - inter);
}

const files = walkHtml(distDir);
const rows = [];
const titles = new Map();
const descs = new Map();
const paraOwners = new Map(); // hash -> [{url, text}]
const allLinks = new Map(); // url -> Set<target>
const faqMismatches = [];
const titleOver48 = [];
const descUnder40 = [];
const missingBreadcrumb = [];
const missingFaqRequired = [];
const EXEMPT_FAQ = new Set(['/', '/404.html', '/search/', '/about/', '/contact/', '/disclosure/', '/privacy/', '/sitemap/']);
const titleOver65 = [];
const dupTitles = [];
const dupDescs = [];
const constCols = [];

for (const f of files) {
  const rel = path.relative(distDir, f).replace(/\\/g, '/');
  const url = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');
  const meta = GROUP_FLOORS[url] || ((url.startsWith('/clients/') && url !== '/clients/') || (url.startsWith('/brands/') && url !== '/brands/') ? { group: 'ENTITY', minHan: 0 } : { group: 'OTHER', minHan: 900 });

  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainM ? mainM[1] : html;
  const textAll = mainHtml.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ');
  const unparsedBold = (textAll.match(/\*\*/g) || []).length;
  const h2s = [...mainHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const dupH2 = h2s.length - new Set(h2s).size;

  if (title.length > 65) titleOver65.push({ url, len: title.length, title });
  if (title.length > 48) titleOver48.push({ url, len: title.length, title });
  if (desc.length < 40) descUnder40.push({ url, len: desc.length, desc });
  let hasBC = false;
  let hasFAQ = false;
  for (const jm of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(jm[1]);
      if (obj['@type'] === 'BreadcrumbList') hasBC = true;
      if (obj['@type'] === 'FAQPage') hasFAQ = true;
    } catch {}
  }
  if (url !== '/' && !hasBC) missingBreadcrumb.push(url);
  if (!EXEMPT_FAQ.has(url) && !hasFAQ) missingFaqRequired.push(url);
  if (titles.has(title)) dupTitles.push({ url, dupOf: titles.get(title), title });
  else titles.set(title, url);
  if (descs.has(desc)) dupDescs.push({ url, dupOf: descs.get(desc) });
  else descs.set(desc, url);

  // Links for BFS click depth
  const outSet = new Set();
  for (const lm of html.matchAll(/<a\s+[^>]*?href="(\/[^"#?]*)"/gi)) {
    const t = lm[1].endsWith('/') || lm[1].endsWith('.html') ? lm[1] : `${lm[1]}/`;
    if (!/\.(csv|svg|xml|txt|json)$/i.test(t)) outSet.add(t);
  }
  allLinks.set(url, outSet);

  // FAQPage JSON-LD sync check
  for (const jm of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(jm[1]);
      if (obj['@type'] === 'FAQPage') {
        const items = obj.mainEntity || [];
        for (const it of items) {
          const q = it.name || '';
          const a = it.acceptedAnswer?.text || '';
          const normDom = mainHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
          if (!normDom.includes(q.replace(/\s+/g, '')) || !normDom.includes(a.replace(/\s+/g, ''))) {
            faqMismatches.push({ url, question: q.slice(0, 40) });
          }
        }
      }
    } catch {}
  }

  // Constant table column check (>= 5 rows, all identical text in one column)
  for (const tm of mainHtml.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)) {
    const tbodyM = tm[1].match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyM) continue;
    const trs = [...tbodyM[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (trs.length < 5) continue;
    const grid = trs.map((tr) => [...tr[1].matchAll(/<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)].map((c) => c[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()));
    const maxCols = Math.min(...grid.map((r) => r.length));
    for (let c = 0; c < maxCols; c++) {
      const vals = grid.map((r) => r[c]);
      if (vals.every((v) => v === vals[0]) && vals[0] !== '') {
        constCols.push({ url, colIndex: c, rows: vals.length, value: vals[0].slice(0, 30) });
      }
    }
  }

  const stats = extractProseStats(html);
  // Register substantive paragraphs (>= 25 Han chars) for cross-page duplicate detection
  for (const p of stats.paragraphs) {
    if (p.tag === 'p' && (p.text.match(/[\u4e00-\u9fff]/g) || []).length >= 25) {
      if (!paraOwners.has(p.hash)) paraOwners.set(p.hash, []);
      paraOwners.get(p.hash).push({ url, sample: p.text.slice(0, 50) });
    }
  }

  rows.push({
    url,
    group: meta.group,
    minHan: meta.minHan,
    han: stats.hanCount,
    gap: Math.max(0, meta.minHan - stats.hanCount),
    status: stats.hanCount >= meta.minHan ? 'PASS' : 'FAIL',
    titleLen: title.length,
    h1Count,
    dupH2,
    unparsedBold,
    shing: shingles5(stats.fullPlain),
  });
}

// Cross-page duplicate paragraphs
const crossDups = [];
for (const [hash, owners] of paraOwners.entries()) {
  const uniqUrls = [...new Set(owners.map((o) => o.url))];
  if (uniqUrls.length > 1) crossDups.push({ hash: hash.slice(0, 10), urls: uniqUrls, sample: owners[0].sample });
}

// Cross-page 5-gram Jaccard >= 0.80
const highSimPairs = [];
for (let i = 0; i < rows.length; i++) {
  if (rows[i].group === 'TOOL_SYS' || rows[i].han < 100) continue;
  for (let j = i + 1; j < rows.length; j++) {
    if (rows[j].group === 'TOOL_SYS' || rows[j].han < 100) continue;
    const sim = jaccard(rows[i].shing, rows[j].shing);
    if (sim >= 0.8) highSimPairs.push({ a: rows[i].url, b: rows[j].url, jaccard5: Number(sim.toFixed(4)) });
  }
}

// Click depth from / via BFS
const depth = new Map([['/', 0]]);
const queue = ['/'];
while (queue.length) {
  const cur = queue.shift();
  const d = depth.get(cur);
  for (const nxt of allLinks.get(cur) || []) {
    if (!allLinks.has(nxt)) continue;
    if (!depth.has(nxt)) {
      depth.set(nxt, d + 1);
      queue.push(nxt);
    }
  }
}
const CORE_NAV_URLS = new Set([
  '/', '/vpn/', '/airport/', '/vpn-vs-airport/', '/free-vs-paid/', '/pricing/', '/billing/', '/refund/', '/methodology/',
  '/use/public-wifi/', '/use/work/', '/use/meeting/', '/use/devices/', '/use/mobile/', '/use/home/', '/use/travel/', '/use/light/',
  '/learn/vpn/', '/learn/proxy/', '/clients/', '/learn/split/', '/learn/privacy/', '/learn/audit/', '/help/connect/', '/learn/speed/',
  '/tools/', '/tools/chooser/', '/tools/cost/', '/search/', '/research/', '/research/usage-cost/', '/brands/', '/brands/guangsuyun/',
  '/guide/how-to-choose-vpn/', '/about/', '/disclosure/', '/privacy/', '/contact/', '/sitemap/',
]);
const unreachable = rows.filter((r) => r.url !== '/404.html' && !depth.has(r.url)).map((r) => r.url);
const depthGt1 = rows
  .filter((r) => CORE_NAV_URLS.has(r.url) && (depth.get(r.url) ?? 99) > 1)
  .map((r) => ({ url: r.url, depth: depth.get(r.url) ?? null }));
const overallMaxDepth = Math.max(0, ...rows.filter((r) => r.url !== '/404.html' && depth.has(r.url)).map((r) => depth.get(r.url)));

console.log('=== V4.3-STRICT GROUP SUMMARY ===');
for (const g of ['PILLAR', 'SA_HUB', 'TOPIC', 'AGG', 'ENTITY', 'HOME', 'TOOL_SYS']) {
  const list = rows.filter((r) => r.group === g);
  const hans = list.map((r) => r.han).sort((a, b) => a - b);
  const fails = list.filter((r) => r.status === 'FAIL').length;
  const med = hans[Math.floor(hans.length / 2)] ?? 0;
  console.log(`  ${g.padEnd(9)} count=${String(list.length).padStart(2)} min=${String(hans[0] ?? 0).padStart(5)} med=${String(med).padStart(5)} max=${String(hans.at(-1) ?? 0).padStart(5)} FAIL=${fails}`);
}

console.log('\n=== PAGES BELOW HARD FLOOR ===');
for (const r of rows.filter((x) => x.status === 'FAIL').sort((a, b) => b.gap - a.gap)) {
  console.log(`  [${r.group}] ${r.url.padEnd(28)} actual=${String(r.han).padStart(5)} floor=${String(r.minHan).padStart(5)} gap=-${r.gap}`);
}

console.log('\n=== MACHINE HARD GATES ===');
console.log('  crossPageDuplicateParagraphs:', crossDups.length, crossDups.slice(0, 5));
console.log('  highSimPairs (5-gram >=0.80):', highSimPairs.length, highSimPairs.slice(0, 5));
console.log('  titleOver65:', titleOver65.length, titleOver65.slice(0, 5));
console.log('  titleOver48:', titleOver48.length, titleOver48.slice(0, 5));
console.log('  descUnder40:', descUnder40.length, descUnder40.slice(0, 5));
console.log('  missingBreadcrumb (non-home):', missingBreadcrumb.length, missingBreadcrumb);
console.log('  missingFaqRequired (art/topic/res/tool/ent):', missingFaqRequired.length, missingFaqRequired);
console.log('  dupTitles:', dupTitles.length, 'dupDescs:', dupDescs.length);
console.log('  faqMismatches:', faqMismatches.length, faqMismatches.slice(0, 5));
console.log('  constCols:', constCols.length, constCols);
console.log('  unreachable:', unreachable.length, unreachable, 'overallMaxDepth:', overallMaxDepth);
console.log('  coreNav clickDepth > 1:', depthGt1.length, depthGt1);
console.log('  unparsedBold total:', rows.reduce((s, r) => s + r.unparsedBold, 0), 'dupH2 total:', rows.reduce((s, r) => s + r.dupH2, 0));

const allPass =
  rows.every((r) => r.status === 'PASS') &&
  crossDups.length === 0 &&
  highSimPairs.length === 0 &&
  titleOver65.length === 0 &&
  titleOver48.length === 0 &&
  descUnder40.length === 0 &&
  missingBreadcrumb.length === 0 &&
  missingFaqRequired.length === 0 &&
  dupTitles.length === 0 &&
  dupDescs.length === 0 &&
  faqMismatches.length === 0 &&
  constCols.length === 0 &&
  unreachable.length === 0 &&
  depthGt1.length === 0 &&
  rows.every((r) => r.unparsedBold === 0 && r.dupH2 === 0 && r.h1Count === 1);

if (process.argv.includes('--enforce') && !allPass) process.exit(1);
