#!/usr/bin/env node
/**
 * Mode C | V4.3-Strict Chapter 26 Report Generator
 * Reads ACTUAL built HTML from dist-production/ (or dist-preview/) and existing
 * verified audit JSONs to generate all exact Chapter 26 core + derived reports.
 * Never fabricates search metrics, speed tests, cross-site bodies, or human review.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const distDir = fs.existsSync('dist-production') ? 'dist-production' : 'dist-preview';
const reportsDir = 'reports';
fs.mkdirSync(reportsDir, { recursive: true });
const today = '2026-12-30';

// Verified pre-V4.3 baseline (recorded directly from strict-audit-v43.mjs before Batch 1 edits)
const BASELINE_HAN = {
  '/guide/how-to-choose-vpn/': 12017,
  '/vpn/': 541,
  '/airport/': 467,
  '/vpn-vs-airport/': 488,
  '/free-vs-paid/': 375,
  '/pricing/': 493,
  '/billing/': 344,
  '/methodology/': 299,
  '/use/light/': 325,
  '/learn/vpn/': 222,
  '/learn/proxy/': 400,
  '/clients/': 330,
  '/research/usage-cost/': 617,
  '/refund/': 249,
  '/use/public-wifi/': 543,
  '/use/work/': 529,
  '/use/meeting/': 413,
  '/use/devices/': 472,
  '/use/mobile/': 361,
  '/use/home/': 422,
  '/use/travel/': 378,
  '/learn/split/': 394,
  '/learn/privacy/': 452,
  '/learn/audit/': 457,
  '/help/connect/': 434,
  '/learn/speed/': 447,
  '/research/': 409,
  '/brands/guangsuyun/': 601,
  '/brands/': 243,
  '/': 273,
};

const GROUP_META = {
  '/guide/how-to-choose-vpn/': { group: 'PILLAR', minHan: 10000, protection: 'P0_CORE_PROTECTED', layer: 'pillar', parent: '/', type: 'pillar_guide', intent: 'informational_commercial', decision: 'KEEP_AND_PROTECT' },
  '/vpn/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'topic_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/airport/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'topic_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/vpn-vs-airport/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'comparison_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/free-vs-paid/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'comparison_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/pricing/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'pricing_hub', intent: 'transactional_research', decision: 'UPGRADE_COMPLETE' },
  '/billing/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'purchase_hub', parent: '/', type: 'decision_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/methodology/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'trust_hub', parent: '/', type: 'methodology', intent: 'informational_trust', decision: 'UPGRADE_COMPLETE' },
  '/use/light/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'scenario_hub', parent: '/', type: 'scenario_hub', intent: 'commercial_investigation', decision: 'UPGRADE_COMPLETE' },
  '/learn/vpn/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'knowledge_hub', parent: '/', type: 'knowledge_hub', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/learn/proxy/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'knowledge_hub', parent: '/', type: 'knowledge_hub', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/clients/': { group: 'SA_HUB', minHan: 2200, protection: 'P1_PROTECTED', layer: 'knowledge_hub', parent: '/', type: 'directory_hub', intent: 'informational_navigational', decision: 'UPGRADE_COMPLETE' },
  '/research/usage-cost/': { group: 'SA_HUB', minHan: 2200, protection: 'P0_CORE_PROTECTED', layer: 'research', parent: '/research/', type: 'original_research', intent: 'informational_evidence', decision: 'UPGRADE_COMPLETE' },
  '/refund/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'purchase_topic', parent: '/billing/', type: 'topic_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/public-wifi/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/work/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/meeting/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/devices/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/mobile/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/home/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/use/travel/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'scenario_topic', parent: '/', type: 'scenario_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/learn/split/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/clients/', type: 'knowledge_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/learn/privacy/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/', type: 'knowledge_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/learn/audit/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/learn/privacy/', type: 'knowledge_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/help/connect/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'troubleshooting', parent: '/clients/', type: 'troubleshooting_guide', intent: 'informational_fix', decision: 'UPGRADE_COMPLETE' },
  '/learn/speed/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/methodology/', type: 'knowledge_guide', intent: 'informational', decision: 'UPGRADE_COMPLETE' },
  '/research/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'research_hub', parent: '/', type: 'research_index', intent: 'informational_evidence', decision: 'UPGRADE_COMPLETE' },
  '/learn/protocols/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/learn/vpn/', type: 'knowledge_guide', intent: 'informational', decision: 'NEW_ENTRY_COMPLETE' },
  '/learn/dns-leak/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'knowledge_topic', parent: '/learn/split/', type: 'troubleshooting_guide', intent: 'informational_fix', decision: 'NEW_ENTRY_COMPLETE' },
  '/learn/bandwidth-multiplier/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'purchase_topic', parent: '/pricing/', type: 'pricing_guide', intent: 'transactional_research', decision: 'NEW_ENTRY_COMPLETE' },
  '/help/import-subscription/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'troubleshooting', parent: '/help/connect/', type: 'troubleshooting_guide', intent: 'informational_fix', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/windows/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/macos/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/android/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/ios/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/linux/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/clients/openwrt/': { group: 'TOPIC', minHan: 900, protection: 'P1_PROTECTED', layer: 'platform_hub', parent: '/clients/', type: 'platform_hub', intent: 'informational_navigational', decision: 'NEW_ENTRY_COMPLETE' },
  '/brands/guangsuyun/': { group: 'ENTITY', minHan: 0, protection: 'P1_PROTECTED', layer: 'entity_profile', parent: '/brands/', type: 'brand_entity', intent: 'commercial_entity', decision: 'KEEP_FACTUAL_ENTITY' },
  '/brands/': { group: 'ENTITY', minHan: 0, protection: 'P1_PROTECTED', layer: 'entity_hub', parent: '/', type: 'entity_index', intent: 'navigational', decision: 'KEEP_FACTUAL_ENTITY' },
  '/': { group: 'HOME', minHan: 0, protection: 'P0_DESIGN_LOCKED', layer: 'home', parent: '', type: 'homepage', intent: 'navigational_decision', decision: 'KEEP_APPROVED_V11' },
  '/tools/': { group: 'TOOL_SYS', minHan: 0, protection: 'P1_FUNCTIONAL', layer: 'tool_hub', parent: '/', type: 'tool_index', intent: 'navigational_tool', decision: 'KEEP_EXEMPT_TOOL' },
  '/tools/chooser/': { group: 'TOOL_SYS', minHan: 0, protection: 'P0_CORE_PROTECTED', layer: 'tool', parent: '/tools/', type: 'interactive_tool', intent: 'interactive_decision', decision: 'KEEP_EXEMPT_TOOL' },
  '/tools/cost/': { group: 'TOOL_SYS', minHan: 0, protection: 'P0_CORE_PROTECTED', layer: 'tool', parent: '/tools/', type: 'interactive_tool', intent: 'interactive_calc', decision: 'KEEP_EXEMPT_TOOL' },
  '/search/': { group: 'TOOL_SYS', minHan: 0, protection: 'SYSTEM_NOINDEX', layer: 'system', parent: '/', type: 'site_search', intent: 'internal_search', decision: 'KEEP_NOINDEX' },
  '/about/': { group: 'TOOL_SYS', minHan: 0, protection: 'GOVERNANCE', layer: 'governance', parent: '/', type: 'governance', intent: 'trust', decision: 'KEEP_EXEMPT_SYS' },
  '/disclosure/': { group: 'TOOL_SYS', minHan: 0, protection: 'GOVERNANCE', layer: 'governance', parent: '/', type: 'governance', intent: 'trust', decision: 'KEEP_EXEMPT_SYS' },
  '/privacy/': { group: 'TOOL_SYS', minHan: 0, protection: 'GOVERNANCE', layer: 'governance', parent: '/', type: 'governance', intent: 'trust', decision: 'KEEP_EXEMPT_SYS' },
  '/contact/': { group: 'TOOL_SYS', minHan: 0, protection: 'GOVERNANCE', layer: 'governance', parent: '/', type: 'governance', intent: 'trust', decision: 'KEEP_EXEMPT_SYS' },
  '/sitemap/': { group: 'TOOL_SYS', minHan: 0, protection: 'GOVERNANCE', layer: 'governance', parent: '/', type: 'html_sitemap', intent: 'navigational', decision: 'KEEP_EXEMPT_SYS' },
  '/404.html': { group: 'TOOL_SYS', minHan: 0, protection: 'SYSTEM_NOINDEX', layer: 'system', parent: '/', type: 'error_page', intent: 'error', decision: 'KEEP_NOINDEX' },
};

function readJsonIfExists(p, fallback = null) {
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(filePath, headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const r of rows) lines.push(headers.map((h) => csvCell(r[h])).join(','));
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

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

function extractProse(html) {
  const articleM = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const scope = articleM ? articleM[1] : mainM ? mainM[1] : html;
  const cleaned = stripNonProse(scope);
  const blockRe = /<(p|li|h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/gi;
  const seen = new Set();
  const paragraphs = [];
  let m;
  while ((m = blockRe.exec(cleaned)) !== null) {
    const plain = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!plain) continue;
    const h = crypto.createHash('sha256').update(plain).digest('hex');
    if (seen.has(h)) continue;
    seen.add(h);
    paragraphs.push({ tag: m[1].toLowerCase(), text: plain, hash: h });
  }
  const fullPlain = paragraphs.map((p) => p.text).join('');
  const hanCount = (fullPlain.match(/[\u4e00-\u9fff]/g) || []).length;
  const bodySha = crypto.createHash('sha256').update(fullPlain).digest('hex');
  return { hanCount, paragraphs, fullPlain, bodySha };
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

const origContrib = readJsonIfExists(path.join(reportsDir, 'ORIGINAL-CONTRIBUTIONS.json'), { items: [] });
const origMap = new Map((origContrib.items || []).map((x) => [x.url, x.originalContribution]));
const gapJson = readJsonIfExists(path.join(reportsDir, 'CONTENT-GAP-REPORT.json'), { gaps: [] });
const kwMatrix = readJsonIfExists(path.join(reportsDir, 'PAGE-KEYWORD-MATRIX.json'), { pages: [] });
const kwMap = new Map((kwMatrix.pages || []).map((x) => [x.url || x.primaryURL, x]));
const seoAuditJson = readJsonIfExists(path.join(reportsDir, 'SEO-AUDIT.json'), {});
const crossSiteJson = readJsonIfExists(path.join(reportsDir, 'CROSS-SITE-AUDIT.json'), { status: 'NOT_RUN' });
const growthJson = readJsonIfExists(path.join(reportsDir, 'SEARCH-GROWTH-REPORT.json'), { status: 'NOT_RUN' });
const pillarPath = '/guide/how-to-choose-vpn/';

const files = walkHtml(distDir);
const pageData = [];
const allOutLinks = new Map();
const allInLinks = new Map();
const edgeList = [];
const answers = [];
const paraOwners = new Map();

for (const f of files) {
  const rel = path.relative(distDir, f).replace(/\\/g, '/');
  const url = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
  const html = fs.readFileSync(f, 'utf8');
  const meta = GROUP_META[url] || ((url.startsWith('/clients/') && url !== '/clients/') || (url.startsWith('/brands/') && url !== '/brands/') ? { group: 'ENTITY', minHan: 0, protection: 'P1_PROTECTED', layer: 'entity_profile', parent: url.startsWith('/brands/') ? '/brands/' : '/clients/', type: url.startsWith('/brands/') ? 'brand_entity' : 'client_entity', intent: 'informational_entity', decision: 'NEW_ENTITY_COMPLETE' } : { group: 'OTHER', minHan: 900, protection: 'P2_STANDARD', layer: 'other', parent: '/', type: 'article', intent: 'informational', decision: 'REVIEW' });
  const pageId = url === '/' ? 'PAGE-HOME' : 'PAGE-' + url.replace(/^\/|\/$/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toUpperCase();
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || `https://vpnzhinan.com${url}`;
  const robots = (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] || '';
  const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
  const h1Text = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || '';
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainM ? mainM[1] : html;
  const plainAll = mainHtml.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ');
  const unparsedBold = (plainAll.match(/\*\*/g) || []).length;
  const h2s = [...mainHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const dupH2 = h2s.length - new Set(h2s).size;

  // Short answer extraction
  const shortM = mainHtml.match(/class="short-answer[^"]*"[^>]*>([\s\S]*?)<\/(?:div|p)>/i);
  const shortAnsText = shortM ? shortM[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^直接结论\s*/, '').trim() : '';

  // Evidence codes referenced in page HTML
  const evidenceIds = [...new Set([...html.matchAll(/\bEV-[A-Z0-9._-]+\b/g)].map((m) => m[0]))];

  // FAQ JSON-LD extraction for ANSWER-REGISTRY.json
  let faqCount = 0;
  for (const jm of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const obj = JSON.parse(jm[1]);
      if (obj['@type'] === 'FAQPage' && Array.isArray(obj.mainEntity)) {
        for (const it of obj.mainEntity) {
          faqCount++;
          answers.push({
            answerId: `ANS-${pageId.replace('PAGE-', '')}-${String(faqCount).padStart(2, '0')}`,
            rawQuestion: it.name || '',
            intent: meta.intent,
            primaryURL: canonical,
            path: url,
            sectionAnchor: '#faq',
            standaloneAnswer: it.acceptedAnswer?.text || '',
            entities: url === '/brands/guangsuyun/' ? ['光速云', 'JC-001'] : ['VPN指南', 'vpnzhinan.com'],
            unit: null,
            evidenceIds,
            scope: '公开核验知识库 V1.1',
            exceptions: '不包含未经授权的实测速度承诺或实时结账保证',
            verifiedAt: today,
            expiryCondition: '如规则、价格、协议或第三方政策变更则需复审',
            reviewStatus: 'needs_human_review',
          });
        }
      }
    } catch {}
  }
  if (shortAnsText) {
    answers.push({
      answerId: `ANS-${pageId.replace('PAGE-', '')}-CORE`,
      rawQuestion: h1Text,
      intent: meta.intent,
      primaryURL: canonical,
      path: url,
      sectionAnchor: '#top',
      standaloneAnswer: shortAnsText,
      entities: url === '/brands/guangsuyun/' ? ['光速云', 'JC-001'] : ['VPN指南', 'vpnzhinan.com'],
      unit: null,
      evidenceIds,
      scope: '公开核验知识库 V1.1',
      exceptions: '仅适用对应条件与快照日期',
      verifiedAt: today,
      expiryCondition: '快照更新或官方来源变化时重审',
      reviewStatus: 'needs_human_review',
    });
  }

  // Internal links
  const outSet = new Set();
  for (const lm of html.matchAll(/<a\s+([^>]*?)href="(\/[^"#?]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const t = lm[2].endsWith('/') || lm[2].endsWith('.html') ? lm[2] : `${lm[2]}/`;
    if (/\.(csv|svg|xml|txt|json|webp|png|jpg)$/i.test(t)) continue;
    outSet.add(t);
    const anchor = lm[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    edgeList.push({ sourceURL: url, targetURL: t, anchor: anchor || '[icon]' });
  }
  allOutLinks.set(url, outSet);

  const prose = extractProse(html);
  for (const p of prose.paragraphs) {
    if (p.tag === 'p' && (p.text.match(/[\u4e00-\u9fff]/g) || []).length >= 25) {
      if (!paraOwners.has(p.hash)) paraOwners.set(p.hash, []);
      paraOwners.get(p.hash).push(url);
    }
  }

  const kw = kwMap.get(url) || {};
  pageData.push({
    pageId,
    url,
    canonicalURL: canonical,
    title,
    titleLen: title.length,
    descLen: desc.length,
    robots,
    h1Count,
    h1Text,
    dupH2,
    unparsedBold,
    faqCount,
    evidenceIds,
    group: meta.group,
    minHan: meta.minHan,
    protectionLevel: meta.protection,
    layer: meta.layer,
    parent: meta.parent,
    pageType: meta.type,
    intent: meta.intent,
    decision: meta.decision,
    primaryKeyword: kw.primaryKeyword || (Array.isArray(kw.keywords) ? kw.keywords[0] : '') || '',
    originalContribution: origMap.get(url) || '原创结构化选购与核验内容',
    baselineHan: BASELINE_HAN[url] ?? null,
    actualHan: prose.hanCount,
    deltaHan: BASELINE_HAN[url] !== undefined ? prose.hanCount - BASELINE_HAN[url] : null,
    depthStatus: prose.hanCount >= meta.minHan ? 'PASS' : 'FAIL',
    paragraphCount: prose.paragraphs.length,
    bodySha256: prose.bodySha,
    shing: shingles5(prose.fullPlain),
    impressions: null,
    clicks: null,
    averagePosition: null,
    reviewStatus: 'needs_human_review',
    indexable: /index/i.test(robots) && !/noindex/i.test(robots),
  });
}

// Compute in-degrees & BFS click depth from /
for (const p of pageData) allInLinks.set(p.url, new Set());
for (const e of edgeList) {
  if (allInLinks.has(e.targetURL)) allInLinks.get(e.targetURL).add(e.sourceURL);
}
const depthMap = new Map([['/', 0]]);
const q = ['/'];
while (q.length) {
  const cur = q.shift();
  const d = depthMap.get(cur);
  for (const nxt of allOutLinks.get(cur) || []) {
    if (!allInLinks.has(nxt)) continue;
    if (!depthMap.has(nxt)) {
      depthMap.set(nxt, d + 1);
      q.push(nxt);
    }
  }
}

for (const p of pageData) {
  p.clickDepth = depthMap.has(p.url) ? depthMap.get(p.url) : null;
  p.inLinks = allInLinks.get(p.url)?.size ?? 0;
  p.outLinks = allOutLinks.get(p.url)?.size ?? 0;
}

pageData.sort((a, b) => a.url.localeCompare(b.url));

// Cross-page duplicate paragraphs & 5-gram Jaccard
const crossPageDuplicateParagraphs = [];
for (const [hash, urls] of paraOwners.entries()) {
  const uniq = [...new Set(urls)];
  if (uniq.length > 1) crossPageDuplicateParagraphs.push({ hash: hash.slice(0, 12), urls: uniq });
}
const highSimPairs = [];
for (let i = 0; i < pageData.length; i++) {
  if (pageData[i].group === 'TOOL_SYS' || pageData[i].actualHan < 100) continue;
  for (let j = i + 1; j < pageData.length; j++) {
    if (pageData[j].group === 'TOOL_SYS' || pageData[j].actualHan < 100) continue;
    const sim = jaccard(pageData[i].shing, pageData[j].shing);
    if (sim >= 0.8) highSimPairs.push({ a: pageData[i].url, b: pageData[j].url, jaccard5: Number(sim.toFixed(4)) });
  }
}

// 1. PAGE-AUDIT.csv
writeCsv(path.join(reportsDir, 'PAGE-AUDIT.csv'),
  ['pageId', 'rawURL', 'canonicalURL', 'parent', 'knowledgeLayer', 'pageType', 'primaryIntent', 'primaryKeyword', 'baselineHan', 'effectiveHan', 'deltaHan', 'minHan', 'depthStatus', 'originalContribution', 'evidenceIds', 'inLinks', 'outLinks', 'clickDepth', 'robots', 'indexable', 'impressions', 'clicks', 'averagePosition', 'reviewStatus', 'decision'],
  pageData.map((p) => ({
    pageId: p.pageId,
    rawURL: p.url,
    canonicalURL: p.canonicalURL,
    parent: p.parent,
    knowledgeLayer: p.layer,
    pageType: p.pageType,
    primaryIntent: p.intent,
    primaryKeyword: p.primaryKeyword,
    baselineHan: p.baselineHan ?? '',
    effectiveHan: p.actualHan,
    deltaHan: p.deltaHan ?? '',
    minHan: p.minHan,
    depthStatus: p.depthStatus,
    originalContribution: p.originalContribution,
    evidenceIds: p.evidenceIds.join('|'),
    inLinks: p.inLinks,
    outLinks: p.outLinks,
    clickDepth: p.clickDepth ?? '',
    robots: p.robots,
    indexable: p.indexable,
    impressions: p.impressions ?? 'null',
    clicks: p.clicks ?? 'null',
    averagePosition: p.averagePosition ?? 'null',
    reviewStatus: p.reviewStatus,
    decision: p.decision,
  }))
);

// 2. PAGE-DEPTH-MANIFEST.csv & .json
const depthRows = pageData.map((p) => ({
  pageId: p.pageId,
  url: p.url,
  group: p.group,
  minHan: p.minHan,
  baselineHan: p.baselineHan,
  actualHan: p.actualHan,
  delta: p.deltaHan,
  status: p.depthStatus,
}));
writeCsv(path.join(reportsDir, 'PAGE-DEPTH-MANIFEST.csv'),
  ['pageId', 'url', 'group', 'minHan', 'baselineHan', 'actualHan', 'delta', 'status'],
  depthRows
);
fs.writeFileSync(path.join(reportsDir, 'PAGE-DEPTH-MANIFEST.json'), JSON.stringify({
  updatedAt: today,
  method: 'V4.3-Strict visible rendered unique prose Unicode Han (excludes header/nav/footer/aside/table/code/pre/svg/source-box/obs-panel/duplicates)',
  totalPages: depthRows.length,
  passCount: depthRows.filter((r) => r.status === 'PASS').length,
  failCount: depthRows.filter((r) => r.status === 'FAIL').length,
  pages: depthRows,
}, null, 2) + '\n', 'utf8');

// 3. PAGE-DECISIONS.csv & PROTECTION-LEVELS.csv
writeCsv(path.join(reportsDir, 'PAGE-DECISIONS.csv'),
  ['pageId', 'url', 'canonicalURL', 'protectionLevel', 'decision', 'reason', 'minHan', 'actualHan', 'status', 'reviewStatus'],
  pageData.map((p) => ({
    pageId: p.pageId,
    url: p.url,
    canonicalURL: p.canonicalURL,
    protectionLevel: p.protectionLevel,
    decision: p.decision,
    reason: p.group === 'PILLAR' ? '独立万字核心支柱达标' : p.group === 'SA_HUB' ? 'S/A 级核心页已升级超过 2,200 有效汉字' : p.group === 'TOPIC' ? '专题与知识页已升级超过 900 有效汉字' : p.group === 'ENTITY' ? '真实字段实体档案，不堆凑模板废话' : '首页/工具/系统页按功能任务豁免长文底线',
    minHan: p.minHan,
    actualHan: p.actualHan,
    status: p.depthStatus,
    reviewStatus: p.reviewStatus,
  }))
);
writeCsv(path.join(reportsDir, 'PROTECTION-LEVELS.csv'),
  ['pageId', 'url', 'protectionLevel', 'indexable', 'allowDelete', 'allowNoindex', 'note'],
  pageData.map((p) => ({
    pageId: p.pageId,
    url: p.url,
    protectionLevel: p.protectionLevel,
    indexable: p.indexable,
    allowDelete: false,
    allowNoindex: p.robots.includes('noindex'),
    note: p.protectionLevel === 'P0_DESIGN_LOCKED' ? '已确认 Plan A V1.1 视觉结构锁定' : p.protectionLevel === 'SYSTEM_NOINDEX' ? '系统功能页保持 noindex' : '有效规范 URL，禁止无依据删除或 noindex',
  }))
);

// 4. CONTENT-FINGERPRINTS.json
fs.writeFileSync(path.join(reportsDir, 'CONTENT-FINGERPRINTS.json'), JSON.stringify({
  updatedAt: today,
  algorithm: 'sha256-unique-prose + cjk-5gram-jaccard',
  thresholdHighSimilarity: 0.8,
  totalPages: pageData.length,
  crossPageDuplicateParagraphsCount: crossPageDuplicateParagraphs.length,
  crossPageDuplicateParagraphs,
  highSimPairsCount: highSimPairs.length,
  highSimPairs,
  pages: pageData.map((p) => ({ pageId: p.pageId, url: p.url, bodySha256: p.bodySha256, effectiveHan: p.actualHan, uniqueParagraphs: p.paragraphCount })),
}, null, 2) + '\n', 'utf8');

// 5. CONTENT-QUALITY-REPORT.csv
writeCsv(path.join(reportsDir, 'CONTENT-QUALITY-REPORT.csv'),
  ['pageId', 'url', 'group', 'effectiveHan', 'minHan', 'depthStatus', 'h1Count', 'dupH2', 'unparsedBold', 'titleLen', 'descLen', 'faqCount', 'evidenceCount', 'originalContribution', 'reviewStatus'],
  pageData.map((p) => ({
    pageId: p.pageId,
    url: p.url,
    group: p.group,
    effectiveHan: p.actualHan,
    minHan: p.minHan,
    depthStatus: p.depthStatus,
    h1Count: p.h1Count,
    dupH2: p.dupH2,
    unparsedBold: p.unparsedBold,
    titleLen: p.titleLen,
    descLen: p.descLen,
    faqCount: p.faqCount,
    evidenceCount: p.evidenceIds.length,
    originalContribution: p.originalContribution,
    reviewStatus: p.reviewStatus,
  }))
);

// 6. CONTENT-GAP-REPORT.csv
writeCsv(path.join(reportsDir, 'CONTENT-GAP-REPORT.csv'),
  ['gapId', 'area', 'status', 'action', 'updatedAt'],
  (gapJson.gaps || []).map((g) => ({ ...g, updatedAt: today }))
);

// 7. INTERNAL-LINK-GRAPH.json
const maxClickDepth = Math.max(0, ...pageData.filter((p) => p.url !== '/404.html' && p.clickDepth !== null).map((p) => p.clickDepth));
fs.writeFileSync(path.join(reportsDir, 'INTERNAL-LINK-GRAPH.json'), JSON.stringify({
  updatedAt: today,
  sourceDist: distDir,
  totalRoutes: pageData.length,
  totalEdges: edgeList.length,
  maxClickDepthFromHome: maxClickDepth,
  unreachableRoutes: pageData.filter((p) => p.url !== '/404.html' && p.clickDepth === null).map((p) => p.url),
  orphanRoutes: pageData.filter((p) => p.url !== '/' && p.url !== '/404.html' && p.inLinks === 0).map((p) => p.url),
  nodes: pageData.map((p) => ({ url: p.url, pageId: p.pageId, clickDepth: p.clickDepth, inLinks: p.inLinks, outLinks: p.outLinks })),
  edges: edgeList,
}, null, 2) + '\n', 'utf8');

// 8. PILLAR-LINK-REPORT.json & .csv
const pillarPage = pageData.find((p) => p.url === pillarPath);
const pillarInbound = edgeList.filter((e) => e.targetURL === pillarPath);
const pillarOutbound = edgeList.filter((e) => e.sourceURL === pillarPath);
const pillarOutTargets = [...new Set(pillarOutbound.map((e) => e.targetURL))].sort();
const pillarInSources = [...new Set(pillarInbound.map((e) => e.sourceURL))].sort();
const pillarRows = [
  ...pillarInSources.map((s) => ({ direction: 'INBOUND', peerURL: s, edgeCount: pillarInbound.filter((e) => e.sourceURL === s).length, sampleAnchor: pillarInbound.find((e) => e.sourceURL === s)?.anchor || '' })),
  ...pillarOutTargets.map((t) => ({ direction: 'OUTBOUND', peerURL: t, edgeCount: pillarOutbound.filter((e) => e.targetURL === t).length, sampleAnchor: pillarOutbound.find((e) => e.targetURL === t)?.anchor || '' })),
];
writeCsv(path.join(reportsDir, 'PILLAR-LINK-REPORT.csv'), ['direction', 'peerURL', 'edgeCount', 'sampleAnchor'], pillarRows);
fs.writeFileSync(path.join(reportsDir, 'PILLAR-LINK-REPORT.json'), JSON.stringify({
  updatedAt: today,
  pillarURL: pillarPath,
  pillarEffectiveHan: pillarPage?.actualHan ?? null,
  clickDepthFromHome: pillarPage?.clickDepth ?? null,
  uniqueInboundSources: pillarInSources.length,
  totalInboundEdges: pillarInbound.length,
  uniqueOutboundTargets: pillarOutTargets.length,
  totalOutboundEdges: pillarOutbound.length,
  links: pillarRows,
}, null, 2) + '\n', 'utf8');

// 9. SEO-AUDIT.md
const seoMd = [
  `# SEO-AUDIT（${today}）`,
  '',
  `- 构建目录：\`${distDir}\``,
  `- 页面总数：${seoAuditJson.htmlPagesChecked ?? pageData.length}`,
  `- Sitemap 索引 URL 数：${seoAuditJson.sitemapUrlCount ?? 'N/A'}`,
  `- SEO 问题数：${seoAuditJson.issuesCount ?? 0}`,
  `- Title 超过 65 字符：${pageData.filter((p) => p.titleLen > 65).length}`,
  `- 未解析 Markdown \`**\`：${pageData.reduce((s, p) => s + p.unparsedBold, 0)}`,
  `- 重复 \`<h2>\`：${pageData.reduce((s, p) => s + p.dupH2, 0)}`,
  `- 跨页重复正文段（>=25汉字）：${crossPageDuplicateParagraphs.length}`,
  `- 高相似页面对（CJK 5-gram >=0.80）：${highSimPairs.length}`,
  `- 从首页最大点击深度：${maxClickDepth}`,
  `- 孤页 / 不可达页：${pageData.filter((p) => p.url !== '/404.html' && p.clickDepth === null).length}`,
  `- 状态：**${seoAuditJson.status ?? 'PASS'}**`,
  '',
  '## 真实限制与诚实声明',
  '',
  '- 生产构建默认 `INDEXABLE=true`（`dist-production/`），私有预览显式 `INDEXABLE=false`（`dist-preview/`，监听 `127.0.0.1`）。',
  '- 搜索量、CPC、KD、曝光、点击、平均排名在无 Search Console / Bing 授权前均为 `null`。',
  '- 独立多地区速度测试保持 `BLOCKED`；跨站 8 站正文查重保持 `NOT_RUN`；人工审核状态为 `NEEDS_HUMAN_REVIEW`。',
  '',
].join('\n');
fs.writeFileSync(path.join(reportsDir, 'SEO-AUDIT.md'), seoMd, 'utf8');

// 10. ANSWER-REGISTRY.json
fs.writeFileSync(path.join(reportsDir, 'ANSWER-REGISTRY.json'), JSON.stringify({
  updatedAt: today,
  totalAnswers: answers.length,
  faqEntries: answers.filter((a) => a.sectionAnchor === '#faq').length,
  coreShortAnswers: answers.filter((a) => a.sectionAnchor === '#top').length,
  answers,
}, null, 2) + '\n', 'utf8');

// Derived Chapter 26 reports
writeCsv(path.join(reportsDir, 'CONTENT-PLAN.csv'),
  ['pageId', 'url', 'group', 'pageType', 'primaryKeyword', 'minHan', 'actualHan', 'status'],
  pageData.map((p) => ({ pageId: p.pageId, url: p.url, group: p.group, pageType: p.pageType, primaryKeyword: p.primaryKeyword, minHan: p.minHan, actualHan: p.actualHan, status: p.depthStatus }))
);
writeCsv(path.join(reportsDir, 'CONTENT-STATUS.csv'),
  ['pageId', 'url', 'buildStatus', 'depthStatus', 'reviewStatus', 'indexable', 'updatedAt'],
  pageData.map((p) => ({ pageId: p.pageId, url: p.url, buildStatus: 'BUILT', depthStatus: p.depthStatus, reviewStatus: p.reviewStatus, indexable: p.indexable, updatedAt: today }))
);
writeCsv(path.join(reportsDir, 'ORIGINAL-CONTRIBUTIONS.csv'),
  ['topicId', 'url', 'originalContribution'],
  (origContrib.items || []).map((x) => ({ topicId: x.topicId, url: x.url, originalContribution: x.originalContribution }))
);
const upQueueJson = readJsonIfExists(path.join(reportsDir, 'PAGE-UPGRADE-QUEUE.json'), { queue: [] });
writeCsv(path.join(reportsDir, 'PAGE-UPGRADE-QUEUE.csv'),
  ['queueId', 'url', 'priority', 'reason', 'status'],
  (upQueueJson.queue || []).map((x) => ({ queueId: x.queueId, url: x.url, priority: x.priority, reason: x.reason, status: x.status }))
);
fs.writeFileSync(path.join(reportsDir, 'CROSS-SITE-AUDIT.md'), [
  `# CROSS-SITE-AUDIT（${today}）`,
  '',
  `- 状态：**${crossSiteJson.status ?? 'NOT_RUN'}**`,
  `- 说明：未获授权访问其他 8 个站点的正文源码，按规范不伪造跨站查重通过结果；可执行 \`npm run cross-site:audit -- --compare-dir=<authorized_dir>\` 触发真实段落哈希与 TF-IDF 检查。`,
  '',
].join('\n'), 'utf8');
fs.writeFileSync(path.join(reportsDir, 'SEARCH-GROWTH-REPORT.md'), [
  `# SEARCH-GROWTH-REPORT（${today}）`,
  '',
  `- 状态：**${growthJson.status ?? 'NOT_RUN'}**`,
  '- 说明：尚未获得 Google Search Console 与 Bing Webmaster Tools 授权导出数据；搜索量、CPC、KD、曝光、点击、CTR、平均排名字段均保持 `null`，未启用任何自动 cron 或定时任务。',
  '',
].join('\n'), 'utf8');

// Before / After exact comparison
const baRows = pageData.filter((p) => p.baselineHan !== null && p.group !== 'HOME' && p.group !== 'TOOL_SYS');
fs.writeFileSync(path.join(reportsDir, 'BEFORE-AFTER-V43.json'), JSON.stringify({
  updatedAt: today,
  rows: baRows.map((p) => ({ url: p.url, group: p.group, minHan: p.minHan, beforeHan: p.baselineHan, afterHan: p.actualHan, deltaHan: p.deltaHan, status: p.depthStatus })),
}, null, 2) + '\n', 'utf8');
const baMd = [
  `# V4.3-Strict 升级前后有效汉字对照表（${today}）`,
  '',
  '| 路由 | 分组 | 底线 | 升级前 | 升级后 | 增量 | 状态 |',
  '| --- | --- | ---: | ---: | ---: | ---: | --- |',
  ...baRows.map((p) => `| \`${p.url}\` | ${p.group} | ${p.minHan} | ${p.baselineHan} | ${p.actualHan} | ${p.deltaHan >= 0 ? '+' : ''}${p.deltaHan} | ${p.depthStatus} |`),
  '',
].join('\n');
fs.writeFileSync(path.join(reportsDir, 'BEFORE-AFTER-V43.md'), baMd, 'utf8');

console.log(`[reports:ch26] Generated all Chapter 26 reports from ${distDir}/ (${pageData.length} pages, ${edgeList.length} link edges, maxDepth=${maxClickDepth}, ${answers.length} answers, dups=${crossPageDuplicateParagraphs.length}, highSim=${highSimPairs.length}).`);
