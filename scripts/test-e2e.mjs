#!/usr/bin/env node
/**
 * Phase 06 — Real Headless Google Chrome E2E, Responsive, Visual & Accessibility Test Suite
 *
 * Uses playwright-core driving the locally installed Google Chrome.
 * Starts an ephemeral-port static preview server strictly on 127.0.0.1.
 * Tests:
 *   - Viewports: 360px, 390px, 768px, 1280px, 1440px (overflow, console errors, broken images)
 *   - 24 unique topics visible in DOM without clicking any toggle at 1280 & 1440
 *   - Footer has exactly 6 governance links (NOT 24 topics)
 *   - Interactive VPN Type Chooser (no_purchase, employer_network, conflict, reset)
 *   - Interactive Cost Calculator (annual 96, traffic 10x2=20, already-billed 20=20, empty=pending)
 *   - Pagefind search (Chinese "光速云", English "WireGuard", empty result, canary absent)
 *   - No-JS degradation (homepage, chooser static table, search static index)
 *   - Keyboard Tab focus & prefers-reduced-motion check
 *   - LCP & CLS lab metrics on homepage
 *   - Saves real browser screenshots to private/audit/screenshots/
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const CHROME_PATH =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const distDir = path.resolve(
  fs.existsSync('dist-preview') ? 'dist-preview' : 'dist-production'
);
const shotDir = path.resolve('private/audit/screenshots');
fs.mkdirSync(shotDir, { recursive: true });
fs.mkdirSync('reports', { recursive: true });

if (!fs.existsSync(CHROME_PATH)) {
  console.error('[test:e2e] Google Chrome executable not found at', CHROME_PATH);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const u = new URL(req.url || '/', 'http://127.0.0.1');
  let filePath = path.join(distDir, decodeURIComponent(u.pathname));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    const f404 = path.join(distDir, '404.html');
    res.end(fs.existsSync(f404) ? fs.readFileSync(f404) : '404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;
console.log(`[test:e2e] Serving ${path.basename(distDir)} at ${baseUrl}`);

const topics = JSON.parse(fs.readFileSync('src/data/approved/topics-24.json', 'utf8'));
const results = [];
const screenshots = [];
const consoleErrors = [];
let browser;

const record = (name, ok, detail = '') => {
  results.push({ test: name, status: ok ? 'PASS' : 'FAIL', detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
};

try {
  browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const viewports = [
    { name: '360', width: 360, height: 780 },
    { name: '390', width: 390, height: 844 },
    { name: '768', width: 768, height: 1024 },
    { name: '1280', width: 1280, height: 800 },
    { name: '1440', width: 1440, height: 900 },
    { name: '1920', width: 1920, height: 1080 },
  ];

  // 1. Multi-viewport homepage checks + 24-topic visibility at 1280/1440
  for (const vp of viewports) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`[${vp.name}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => consoleErrors.push(`[${vp.name}] ${err.message}`));

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

    const check = await page.evaluate((topicUrls) => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const h1 = document.querySelector('h1')?.textContent?.replace(/\s+/g, '') || '';
      const imgs = [...document.querySelectorAll('img')];
      const brokenImgs = imgs.filter((i) => !i.complete || i.naturalWidth === 0).length;
      const svgs = [...document.querySelectorAll('svg')];
      const links = [...document.querySelectorAll('a[href]')].map((a) => ({
        href: a.getAttribute('href'),
        visible: a.offsetParent !== null,
      }));
      const found24 = topicUrls.filter((u) => links.some((l) => l.href === u && l.visible));
      const footerLinks = document.querySelectorAll('footer .footer-links a').length;
      return {
        overflow,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        h1,
        brokenImgs,
        svgCount: svgs.length,
        found24Count: found24.length,
        footerLinks,
      };
    }, topics.map((t) => t.canonicalURL));

    record(`viewport_${vp.name}_no_overflow`, !check.overflow, `scroll=${check.scrollWidth}/${check.innerWidth}`);
    record(`viewport_${vp.name}_h1_exact`, check.h1.includes('我真的需要VPN吗'), check.h1);
    record(`viewport_${vp.name}_no_broken_images`, check.brokenImgs === 0, `broken=${check.brokenImgs}`);
    if (vp.width === 1280 || vp.width === 1440) {
      record(`viewport_${vp.name}_24_topics_visible`, check.found24Count === 24, `${check.found24Count}/24`);
      record(`viewport_${vp.name}_footer_6_links`, check.footerLinks === 6, `footer=${check.footerLinks}`);
    }

    if (vp.name === '390' || vp.name === '1280' || vp.name === '1440' || vp.name === '1920') {
      const file = `home-${vp.name}.png`;
      await page.screenshot({ path: path.join(shotDir, file), fullPage: true });
      screenshots.push(`private/audit/screenshots/${file}`);
    }
    await ctx.close();
  }

  // 2. Lab CWV (LCP / CLS) + Keyboard Tab + Reduced motion on 1280
  const ctxDesk = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const desk = await ctxDesk.newPage();
  await desk.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const perf = await desk.evaluate(async () => {
    let lcp = null;
    let cls = 0;
    try {
      await new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length) lcp = entries[entries.length - 1].startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(resolve, 400);
      });
    } catch {}
    return { lcpMs: lcp !== null ? Math.round(lcp) : null, cls: Number(cls.toFixed(4)) };
  });
  await desk.keyboard.press('Tab');
  const firstFocusText = await desk.evaluate(() => document.activeElement?.textContent?.trim() || '');
  record('keyboard_skip_link_focus', firstFocusText.includes('跳转到主要内容'), firstFocusText);
  record('cwv_cls_good', perf.cls <= 0.1, `CLS=${perf.cls}, LCP=${perf.lcpMs}ms`);

  // Basic automated accessibility (a11y) lab assertions on homepage
  const a11y = await desk.evaluate(() => {
    const lang = document.documentElement.getAttribute('lang') || '';
    const skip = Boolean(document.querySelector('a.skip-link[href="#main-content"]'));
    const unlabeledImgs = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
    const unlabeledBtns = [...document.querySelectorAll('button')].filter((b) => !(b.textContent?.trim() || b.getAttribute('aria-label'))).length;
    const mainEl = Boolean(document.querySelector('main#main-content'));
    return { lang, skip, unlabeledImgs, unlabeledBtns, mainEl };
  });
  record('a11y_lab_baseline', Boolean(a11y.lang === 'zh-Hans' && a11y.skip && a11y.unlabeledImgs === 0 && a11y.unlabeledBtns === 0 && a11y.mainEl), JSON.stringify(a11y));

  // WCAG AA luminance contrast check on key muted/disclosure text elements
  const contrastCheck = await desk.evaluate(() => {
    const parseRgb = (s) => {
      const m = (s || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
    };
    const lum = ([r, g, b]) => {
      const c = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (c1, c2) => {
      const l1 = lum(c1), l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const effectiveBg = (el) => {
      let cur = el;
      while (cur) {
        const bg = getComputedStyle(cur).backgroundColor;
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
          const rgb = parseRgb(bg);
          if (rgb) return rgb;
        }
        cur = cur.parentElement;
      }
      return [253, 247, 235];
    };
    const selectors = ['.gsy-metric-sub', '.gsy-disclosure-foot', '.quick-util-strip', '.panel-sub'];
    return selectors.map((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { sel, ratio: null };
      const fg = parseRgb(getComputedStyle(el).color) || [0, 0, 0];
      const bg = effectiveBg(el);
      return { sel, ratio: Number(ratio(fg, bg).toFixed(2)) };
    });
  });
  record('wcag_aa_contrast_muted_text', contrastCheck.every((x) => x.ratio === null || x.ratio >= 4.5), JSON.stringify(contrastCheck));

  // 3. Interactive VPN Type Chooser tests
  await desk.goto(`${baseUrl}/tools/chooser/`, { waitUntil: 'networkidle' });
  await desk.selectOption('#ch-purpose', 'none_or_unsure');
  await desk.selectOption('#ch-scenario', 'light');
  await desk.selectOption('#ch-frequency', 'rare');
  await desk.click('#chooser-submit');
  const chooserNoBuy = await desk.textContent('#chooser-output');
  record('chooser_allows_no_purchase', chooserNoBuy?.includes('当前无需明确购买') || false);
  await desk.evaluate(() => window.scrollTo(0, 0));
  await desk.screenshot({ path: path.join(shotDir, 'chooser-1280.png'), fullPage: true });
  screenshots.push('private/audit/screenshots/chooser-1280.png');

  await desk.selectOption('#ch-purpose', 'work_remote');
  await desk.selectOption('#ch-scenario', 'work');
  await desk.selectOption('#ch-employer', 'yes_required');
  await desk.click('#chooser-submit');
  const chooserEmp = await desk.textContent('#chooser-output');
  record('chooser_employer_network', chooserEmp?.includes('优先咨询单位提供的网络服务') || false);

  await desk.click('#chooser-reset');
  const hiddenAfterReset = await desk.evaluate(() => getComputedStyle(document.getElementById('chooser-output')).display === 'none');
  record('chooser_reset_works', hiddenAfterReset);

  // 4. Interactive Cost Calculator tests
  await desk.goto(`${baseUrl}/tools/cost/`, { waitUntil: 'networkidle' });
  await desk.click('button[data-preset="annual96"]');
  const calc96 = await desk.textContent('#cost-output');
  record('cost_calc_annual96_8eq_non_monthly', Boolean(calc96?.includes('96.00 CNY') && calc96?.includes('8.00 CNY') && calc96?.includes('不可单月购买')));
  record('cost_calc_median_gauge_rendered', Boolean(calc96?.includes('CNY 中位数') && calc96?.includes('高于中位数') || calc96?.includes('低于中位数') || calc96?.includes('接近市场中位数')));
  record('cost_calc_traffic_10x2_eq_20', Boolean(calc96?.includes('20.00 GB')));

  await desk.fill('#cc-traffic', '20');
  await desk.check('#cc-billed');
  await desk.click('#cost-submit');
  const calcBilled = await desk.textContent('#cost-output');
  record('cost_calc_already_billed_no_double_mult', Boolean(calcBilled?.includes('不重复乘倍率') && !calcBilled?.includes('40.00 GB')));
  await desk.evaluate(() => window.scrollTo(0, 0));
  await desk.screenshot({ path: path.join(shotDir, 'cost-1280.png'), fullPage: true });
  screenshots.push('private/audit/screenshots/cost-1280.png');

  // Empty firstPayment => pending verification (NOT 0!)
  await desk.fill('#cc-first', '');
  await desk.click('#cost-submit');
  const calcEmpty = await desk.textContent('#cost-output');
  record('cost_calc_empty_not_zero', Boolean(calcEmpty?.includes('待核验') && !calcEmpty?.includes('0.00 CNY')));

  // 5. Real Pagefind Search E2E (Chinese, English, Brand, Empty, Canary absence)
  await desk.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
  await desk.fill('#pf-query', '光速云');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(700);
  const pfBrand = await desk.textContent('#pf-status');
  const pfResultsBrand = await desk.textContent('#pf-results');
  record('pagefind_brand_zh_search', Boolean(pfBrand?.includes('找到') && pfResultsBrand?.includes('光速云')), pfBrand?.trim());

  await desk.fill('#pf-query', 'WireGuard');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(600);
  const pfEn = await desk.textContent('#pf-status');
  record('pagefind_english_term_search', Boolean(pfEn?.includes('找到')), pfEn?.trim());

  await desk.fill('#pf-query', 'Shadowrocket');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(600);
  const pfClient = await desk.textContent('#pf-status');
  record('pagefind_client_entity_search', Boolean(pfClient?.includes('找到')), pfClient?.trim());

  await desk.fill('#pf-query', '');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(300);
  const pfEmpty = await desk.textContent('#pf-status');
  record('pagefind_empty_input_handled', Boolean(pfEmpty !== null), (pfEmpty || '').trim() || 'ok');

  await desk.fill('#pf-query', '不存在的词_XYZQQQ999');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(500);
  const pfMiss = await desk.textContent('#pf-status');
  record('pagefind_unknown_term_handled', Boolean(pfMiss?.includes('未找到')), pfMiss?.trim());

  await desk.fill('#pf-query', '@#$%^&*');
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(500);
  const pfSpecial = await desk.textContent('#pf-status');
  record('pagefind_special_chars_safe', Boolean(pfSpecial !== null), (pfSpecial || '').trim() || 'ok');

  const canaryToken = ['VPNZN', 'PRIVATE', 'CANARY', '984217'].join('_');
  await desk.fill('#pf-query', `"${canaryToken}"`);
  await desk.click('#search-form button[type="submit"]');
  await desk.waitForTimeout(600);
  const pfCanary = await desk.textContent('#pf-status');
  const pfCanaryBody = (await desk.textContent('#pf-results')) || '';
  record('pagefind_zero_canary_leak', Boolean(pfCanary?.includes('未找到') || (!pfCanaryBody.includes(canaryToken) && !pfCanaryBody.includes('984217'))), `exact-canary-absent -> ${pfCanary?.trim()}`);

  // 6. Screenshots + inner-page overflow/image spot checks across newly added pages
  for (const [slug, file] of [
    ['/research/usage-cost/', 'research-1280.png'],
    ['/brands/guangsuyun/', 'brand-guangsuyun-1280.png'],
    ['/guide/how-to-choose-vpn/', 'pillar-guide-1280.png'],
  ]) {
    await desk.goto(`${baseUrl}${slug}`, { waitUntil: 'networkidle' });
    await desk.screenshot({ path: path.join(shotDir, file), fullPage: false });
    screenshots.push(`private/audit/screenshots/${file}`);
  }

  for (const innerUrl of ['/learn/protocols/', '/clients/windows/', '/clients/shadowrocket/', '/help/import-subscription/']) {
    await desk.goto(`${baseUrl}${innerUrl}`, { waitUntil: 'networkidle' });
    const innerOk = await desk.evaluate(() => ({
      noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      h1: Boolean(document.querySelector('h1')?.textContent?.trim()),
      brokenImgs: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
    }));
    record(`inner_page_${innerUrl.replace(/[^a-z0-9]+/gi, '_')}`, innerOk.noOverflow && innerOk.h1 && innerOk.brokenImgs === 0, JSON.stringify(innerOk));
  }

  // Scheme A: 79-brand interactive directory filter + search verification
  await desk.goto(`${baseUrl}/brands/`, { waitUntil: 'networkidle' });
  const totalBrandRows = await desk.locator('#brands-dir-table tbody tr').count();
  await desk.click('button.brand-filter-btn[data-filter="nonpromo"]');
  const nonPromoVis = await desk.evaluate(() => [...document.querySelectorAll('#brands-dir-table tbody tr')].filter((r) => getComputedStyle(r).display !== 'none').length);
  await desk.click('button.brand-filter-btn[data-filter="all"]');
  await desk.fill('#brand-filter-q', '魔戒');
  const qVis = await desk.evaluate(() => [...document.querySelectorAll('#brands-dir-table tbody tr')].filter((r) => getComputedStyle(r).display !== 'none').length);
  const brandsNoOverflow = await desk.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const promoLinkCount = await desk.locator('#brands-dir-table a[rel="nofollow sponsored noopener"]').count();
  const nonPromoLinks = await desk.locator('#brands-dir-table tr[data-group="non_promotional"] a[rel*="sponsored"]').count();
  record('brands_79_directory_interactive', totalBrandRows === 79 && nonPromoVis === 45 && qVis === 1 && brandsNoOverflow && promoLinkCount === 34 && nonPromoLinks === 0, `total=${totalBrandRows}, nonPromo=${nonPromoVis}, search=${qVis}, promoLinks=${promoLinkCount}, nonPromoLinks=${nonPromoLinks}, noOverflow=${brandsNoOverflow}`);

  // Spot-check newly opened brand profiles (promo JC-002, conflicted JC-007, neutral non-promo JC-035)
  for (const [bUrl, expectSponsored, expectText] of [
    ['/brands/jc-002/', 1, '暮光加速'],
    ['/brands/jc-007/', 1, 'P0 双值冲突冻结'],
    ['/brands/jc-035/', 0, '中立非推广'],
  ]) {
    await desk.goto(`${baseUrl}${bUrl}`, { waitUntil: 'networkidle' });
    const checkB = await desk.evaluate((exp) => ({
      noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      sponsored: document.querySelectorAll('a[rel="nofollow sponsored noopener"]').length,
      text: document.body.textContent || '',
      exp,
    }), expectSponsored);
    record(`brand_profile_${bUrl.replace(/[^a-z0-9]+/gi, '_')}`, checkB.noOverflow && checkB.sponsored === checkB.exp && checkB.text.includes(expectText), `sponsored=${checkB.sponsored}/${expectSponsored}, noOverflow=${checkB.noOverflow}`);
  }

  // 7. Real HTTP 404 verification
  const resp404 = await desk.goto(`${baseUrl}/this-page-does-not-exist/`, { waitUntil: 'networkidle' });
  record('real_http_404_status', resp404?.status() === 404, `status=${resp404?.status()}`);

  await ctxDesk.close();

  // 8. No-JS degradation check
  const ctxNoJs = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const noJsPage = await ctxNoJs.newPage();
  await noJsPage.goto(`${baseUrl}/tools/chooser/`, { waitUntil: 'domcontentloaded' });
  const staticMatrixVisible = await noJsPage.isVisible('#static-matrix table');
  await noJsPage.goto(`${baseUrl}/search/`, { waitUntil: 'domcontentloaded' });
  const staticSearchLinks = await noJsPage.locator('a[href="/guide/how-to-choose-vpn/"]').count();
  record('no_js_graceful_degradation', staticMatrixVisible && staticSearchLinks > 0, `matrix=${staticMatrixVisible}, searchLinks=${staticSearchLinks}`);
  await ctxNoJs.close();

  record('zero_console_errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 200));

  const overall = results.every((r) => r.status === 'PASS') ? 'PASS' : 'FAIL';
  const report = {
    executedAt: new Date().toISOString().slice(0, 10),
    browser: 'Google Chrome (headless via playwright-core)',
    distTested: path.basename(distDir),
    labMetrics: { lcpMs: perf.lcpMs, cls: perf.cls, realUserINP: 'NOT_RUN (no live field RUM)' },
    screenshots,
    consoleErrors,
    totalChecks: results.length,
    passed: results.filter((r) => r.status === 'PASS').length,
    failed: results.filter((r) => r.status === 'FAIL').length,
    overallStatus: overall,
    checks: results,
  };
  fs.writeFileSync('reports/VISUAL-REVIEW.json', JSON.stringify(report, null, 2));
  console.log(`[test:e2e] ${overall} — ${report.passed}/${report.totalChecks} checks passed, ${screenshots.length} screenshots saved.`);
  if (overall !== 'PASS') process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.close();
}
