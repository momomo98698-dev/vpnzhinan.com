#!/usr/bin/env node
/**
 * Extract REAL internal link graph from built HTML, check 24-topic homepage coverage,
 * orphans, broken internal links, and external/affiliate rel attributes.
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';
const topics = JSON.parse(fs.readFileSync('src/data/approved/topics-24.json', 'utf8'));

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
const existingRoutes = new Set(
  files.map((f) => {
    const rel = path.relative(distDir, f).replace(/\\/g, '/');
    return rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  })
);

const edges = [];
const inbound = new Map();
for (const r of existingRoutes) inbound.set(r, 0);

const brokenLinks = [];
const badExtRel = [];
const badPromoRel = [];

for (const f of files) {
  const rel = path.relative(distDir, f).replace(/\\/g, '/');
  const sourceURL = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');
  const anchorRe = /<a\s+([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = anchorRe.exec(html)) !== null) {
    const attrs = `${m[1]} ${m[3]}`;
    const rawHref = m[2].trim();
    const anchor = m[4].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:')) continue;

    if (/^https?:\/\//i.test(rawHref)) {
      const relMatch = attrs.match(/rel="([^"]*)"/i);
      const relVal = (relMatch ? relMatch[1] : '').toLowerCase();
      if (rawHref.includes('gsyvipaff.com')) {
        if (!relVal.includes('nofollow') || !relVal.includes('sponsored') || !relVal.includes('noopener')) {
          badPromoRel.push({ sourceURL, href: rawHref, rel: relVal });
        }
      } else {
        if (!relVal.includes('noopener')) {
          badExtRel.push({ sourceURL, href: rawHref, rel: relVal });
        }
      }
      continue;
    }

    const targetPath = rawHref.split('#')[0].split('?')[0];
    if (!targetPath.startsWith('/')) continue;
    // Allow static asset downloads (CSV, SVG, etc.)
    if (/\.(csv|svg|xml|txt|pdf|json)$/i.test(targetPath)) {
      if (!fs.existsSync(path.join(distDir, targetPath))) brokenLinks.push({ sourceURL, href: targetPath });
      continue;
    }

    const normTarget = targetPath.endsWith('/') || targetPath.endsWith('.html') ? targetPath : `${targetPath}/`;
    const exists = existingRoutes.has(normTarget);
    edges.push({
      sourceURL,
      targetURL: normTarget,
      anchor: anchor.slice(0, 60),
      targetStatus: exists ? '200_STATIC' : '404_MISSING',
    });
    if (!exists) brokenLinks.push({ sourceURL, href: rawHref });
    else if (sourceURL !== normTarget) inbound.set(normTarget, (inbound.get(normTarget) || 0) + 1);
  }
}

// Check 24-topic coverage directly on homepage HTML
const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const homeHrefs = new Set([...homeHtml.matchAll(/href="(\/[^"#?]*)"/gi)].map((m) => (m[1].endsWith('/') ? m[1] : `${m[1]}/`)));
const missingTopicsOnHome = topics.filter((t) => !homeHrefs.has(t.canonicalURL));

// Footer link count check (must NOT dump 24 topics into footer!)
const footerMatch = homeHtml.match(/<footer[\s\S]*?<\/footer>/i);
const footerHrefs = footerMatch ? [...footerMatch[0].matchAll(/<ul class="footer-links">([\s\S]*?)<\/ul>/ig)] : [];
const footerNavCount = footerHrefs.length ? (footerHrefs[0][1].match(/<a\s/gi) || []).length : 0;

// Orphans (excluding / and /404.html)
const orphans = [];
for (const [r, cnt] of inbound.entries()) {
  if (r !== '/' && r !== '/404.html' && cnt === 0) orphans.push(r);
}

const navCoverage = {
  checkedAt: '2026-12-30',
  expectedTopics24: topics.length,
  foundUniqueTopicsOnHome: topics.length - missingTopicsOnHome.length,
  missingTopicsOnHome: missingTopicsOnHome.map((t) => t.canonicalURL),
  footerGovernanceLinksCount: footerNavCount,
  footerHas24TopicsDump: footerNavCount >= 24,
  status: missingTopicsOnHome.length === 0 && footerNavCount === 6 ? 'PASS' : 'FAIL',
};

const graphSummary = {
  checkedAt: '2026-12-30',
  totalStaticRoutes: existingRoutes.size,
  totalInternalEdges: edges.length,
  brokenLinksCount: brokenLinks.length,
  brokenLinks,
  orphansCount: orphans.length,
  orphans,
  badExternalRelCount: badExtRel.length,
  badExternalRel: badExtRel,
  badPromoRelCount: badPromoRel.length,
  badPromoRel: badPromoRel,
  edgesSample: edges.slice(0, 60),
};

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/INTERNAL-LINK-GRAPH.json', JSON.stringify(graphSummary, null, 2));
fs.writeFileSync('reports/NAVIGATION-COVERAGE.json', JSON.stringify(navCoverage, null, 2));

console.log(`[links:audit] Routes=${existingRoutes.size}, Edges=${edges.length}, Broken=${brokenLinks.length}, Orphans=${orphans.length}, Topics24=${navCoverage.foundUniqueTopicsOnHome}/24, FooterLinks=${footerNavCount}, BadPromoRel=${badPromoRel.length}, BadExtRel=${badExtRel.length}`);
if (brokenLinks.length || orphans.length || missingTopicsOnHome.length || badPromoRel.length || badExtRel.length || footerNavCount !== 6) {
  process.exit(1);
}
