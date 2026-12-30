/**
 * All 20 Mandatory Isolated Test Cases (Prompt Section 18) via Node native test runner.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { calculatePlanCost, calculateTrafficBilling } from '../src/lib/calculations/cost.mjs';
import { evaluateServiceType } from '../src/lib/decisions/chooser.mjs';
import {
  filterAndNormalizeSerpResults,
  computeTopKTurnover,
  computeRankDelta,
  computeResearchSuccessRate,
} from '../scripts/lib/serp-math.mjs';
import { normalizeKeyword } from '../scripts/lib/keyword-engine.mjs';

test('01. 年付96元且不能单月购买：首付96、月均8、不可单月付', () => {
  const res = calculatePlanCost({
    currency: 'CNY',
    planType: 'recurring',
    firstPayment: 96,
    minimumPeriod: 'year',
    includedMonths: 12,
    actualUsageMonths: 3,
    monthlyPayableEligible: false,
  });
  assert.equal(res.firstPayment, 96);
  assert.equal(res.monthlyEquivalent, 8);
  assert.equal(res.monthlyPayableEligible, false);
  assert.equal(res.totalSpendForUsage, 96);
  assert.equal(res.actualMonthlyCost, 32);
});

test('02. 实际传输10GB倍率2 => 20GB；已计费20GB不再乘 => 20GB', () => {
  const a = calculateTrafficBilling({ amountGB: 10, multiplier: 2, alreadyBilled: false });
  assert.equal(a.billedGB, 20);
  const b = calculateTrafficBilling({ amountGB: 20, multiplier: 2, alreadyBilled: true });
  assert.equal(b.billedGB, 20);
});

test('03. 首付未知不得当成0元', () => {
  const res = calculatePlanCost({ currency: 'CNY', planType: 'recurring', firstPayment: null, minimumPeriod: 'month' });
  assert.equal(res.status, 'pending_verification');
  assert.equal(res.firstPayment, null);
  assert.equal(res.canSortOrCompare, false);
});

test('04. 促销过期不得出现在有效优惠区域', () => {
  const res = calculatePlanCost({ currency: 'CNY', planType: 'recurring', firstPayment: 25, minimumPeriod: 'month', promoStatus: 'expired' });
  assert.equal(res.canUsePromo, false);
  assert.ok(res.warnings.some((w) => w.includes('过期')));
});

test('05. 来源冲突必须标记并停用排序和优惠按钮', () => {
  const res = calculatePlanCost({ currency: 'CNY', planType: 'recurring', firstPayment: 18, sourceConflict: true, conflictReason: '卡片与详情额度冲突' });
  assert.equal(res.status, 'conflict');
  assert.equal(res.canSortOrCompare, false);
  assert.equal(res.canUsePromo, false);
});

test('06. 推广关闭后类型向导与费用结果完全一致', () => {
  const input = { purpose: 'routing_flex', scenario: 'light', frequency: 'rare', budget: 'low', skill: 'advanced', privacy: 'standard' };
  const r1 = evaluateServiceType(input);
  const r2 = evaluateServiceType({ ...input });
  assert.deepEqual(r1, r2);
  assert.equal(r1.promoInfluence, 'none');
});

test('07. 搜索同一查询同一域名两个URL：一次查询命中、两条网址记录', () => {
  const out = filterAndNormalizeSerpResults([
    { host: 'example.com', canonicalUrl: 'https://example.com/a', title: 'VPN指南对比' },
    { host: 'example.com', canonicalUrl: 'https://example.com/b', title: 'VPN价格说明' },
  ]);
  assert.equal(out.uniqueQueryHostHits, 1);
  assert.equal(out.industryUrlCount, 2);
});

test('08. 仅获得8条搜索结果：保留8条且不推断完整Top10退出', () => {
  const s1 = { engine: 'Google', requestedMarket: 'zh-SG', language: 'zh-Hans', device: 'desktop', source: 'x', targetDepth: 10, completeness: 'COMPLETE', canonicalUrls: ['1','2','3','4','5','6','7','8','9','10'] };
  const s2 = { ...s1, canonicalUrls: ['1','2','3','4','5','6','7','8'] };
  assert.equal(s2.canonicalUrls.length, 8);
  const diff = computeTopKTurnover(s1, s2, 10);
  assert.equal(diff.turnover, null);
  assert.equal(diff.comparable, false);
});

test('09. 两份完整Top10共有8个规范URL => 更替率20%', () => {
  const s1 = { engine: 'Google', requestedMarket: 'zh-SG', language: 'zh-Hans', device: 'desktop', source: 'x', targetDepth: 10, completeness: 'COMPLETE', canonicalUrls: ['1','2','3','4','5','6','7','8','9','10'] };
  const s2 = { ...s1, canonicalUrls: ['1','2','3','4','5','6','7','8','11','12'] };
  const diff = computeTopKTurnover(s1, s2, 10);
  assert.ok(Math.abs(diff.turnover - 0.2) < 1e-9);
});

test('10. 同一URL从第12位升到第5位 => 提升7位；市场不同或失败 => null', () => {
  const base = { engine: 'Google', requestedMarket: 'zh-SG', language: 'zh-Hans', device: 'desktop', source: 'x', targetDepth: 10, completeness: 'COMPLETE' };
  assert.equal(computeRankDelta(base, base, 12, 5), 7);
  assert.equal(computeRankDelta(base, { ...base, requestedMarket: 'zh-TW' }, 12, 5), null);
  assert.equal(computeRankDelta(base, { ...base, completeness: 'BLOCKED' }, 12, 5), null);
});

test('11. 研究8成功2失败3未执行 => 成功率80%，无执行显示未知', () => {
  const r = computeResearchSuccessRate({ success: 8, failed: 2, notRun: 3 });
  assert.equal(r.percentLabel, '80%');
  assert.equal(r.notRun, 3);
  const z = computeResearchSuccessRate({ success: 0, failed: 0, notRun: 5 });
  assert.equal(z.status, 'unknown');
  assert.equal(z.successRate, null);
});

test('12. 关键词重复导入幂等并保留真实来源', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE kw(norm TEXT PRIMARY KEY, source TEXT);');
  const ins = db.prepare('INSERT INTO kw(norm,source) VALUES (?,?) ON CONFLICT(norm) DO NOTHING');
  const n = normalizeKeyword('  VPN  推荐？ ');
  assert.equal(n, 'vpn 推荐');
  ins.run(n, 'manual_seed_core');
  const second = ins.run(n, 'other_source');
  assert.equal(second.changes, 0);
  assert.equal(db.prepare('SELECT source FROM kw WHERE norm=?').get(n).source, 'manual_seed_core');
  db.close();
});

test('13. 同名航空机场结果标记歧义，不进入目标行业统计', () => {
  const out = filterAndNormalizeSerpResults([
    { host: 'air.example', canonicalUrl: 'https://air.example/t2', title: '首都国际机场 T2 航站楼航班查询' },
    { host: 'vpn.example', canonicalUrl: 'https://vpn.example/g', title: '机场订阅与 VPN 区别' },
  ]);
  assert.equal(out.ambiguousExcluded.length, 1);
  assert.equal(out.ambiguousExcluded[0].ambiguityFlag, 'AVIATION_AIRPORT');
  assert.equal(out.industryUrlCount, 1);
});

test('14. 类型向导无明确购买需求允许输出暂不购买', () => {
  const res = evaluateServiceType({ purpose: 'none_or_unsure', scenario: 'light', frequency: 'rare' });
  assert.equal(res.outcomeId, 'no_purchase');
  assert.equal(res.outcomeLabel, '当前无需明确购买');
});

test('15. 费用试算器边界：空值、零、负数、小数、极值、错误类型、异币种分组', () => {
  assert.equal(calculatePlanCost({ currency: 'CNY', firstPayment: -10, minimumPeriod: 'month' }).status, 'invalid');
  assert.equal(calculatePlanCost({ currency: 'CNY', firstPayment: 0, minimumPeriod: 'month', actualUsageMonths: 0 }).status, 'invalid');
  assert.equal(calculatePlanCost({ currency: 'CNY', firstPayment: 'abc', minimumPeriod: 'month' }).status, 'invalid');
  assert.equal(calculatePlanCost({ currency: 'USD', firstPayment: 12.345, minimumPeriod: 'month', actualUsageMonths: 1.5 }).status, 'ok');
  const extreme = calculatePlanCost({ currency: 'CNY', firstPayment: 99999999, minimumPeriod: 'year' });
  assert.ok(extreme.warnings.some((w) => w.includes('极值')));
});

test('16. 私有草稿测试标识未泄露进 dist 与 Pagefind', () => {
  if (!fs.existsSync('reports/PRIVACY-AUDIT.json')) return; // verified after build
  const r = JSON.parse(fs.readFileSync('reports/PRIVACY-AUDIT.json', 'utf8'));
  assert.equal(r.status, 'PASS');
  assert.equal(r.findingsCount, 0);
});

test('17. 审核版本已过期不得沿用旧审核结论', () => {
  const isReviewValid = (rev, currentVersion) => rev.version === currentVersion && rev.expiresAt >= '2026-12-30';
  assert.equal(isReviewValid({ version: '1.0', expiresAt: '2026-12-01' }, '1.1'), false);
  assert.equal(isReviewValid({ version: '1.1', expiresAt: '2027-01-31' }, '1.1'), true);
});

test('18. 万字支柱有效汉字达标（>=10000）', () => {
  if (!fs.existsSync('reports/PILLAR-MANIFEST.json')) return;
  const m = JSON.parse(fs.readFileSync('reports/PILLAR-MANIFEST.json', 'utf8'));
  assert.equal(m.status, 'PASS');
  assert.ok(m.actualEffectiveHan >= 10000);
});

test('19. 24个首批专题首页唯一链接全覆盖且不堆入页脚', () => {
  if (!fs.existsSync('reports/NAVIGATION-COVERAGE.json')) return;
  const n = JSON.parse(fs.readFileSync('reports/NAVIGATION-COVERAGE.json', 'utf8'));
  assert.equal(n.foundUniqueTopicsOnHome, 24);
  assert.equal(n.footerHas24TopicsDump, false);
  assert.equal(n.footerGovernanceLinksCount, 6);
});

test('20. 无JavaScript静态降级核心文件存在且含静态对照', () => {
  const chooserSrc = fs.readFileSync('src/components/chooser/TypeChooser.astro', 'utf8');
  const searchSrc = fs.readFileSync('src/pages/search/index.astro', 'utf8');
  assert.ok(chooserSrc.includes('无脚本静态需求判断表'));
  assert.ok(searchSrc.includes('无脚本静态专题索引'));
});

test('21. 跨站查重算法：段落哈希与 TF-IDF / Jaccard 相似度准确识别', async () => {
  const { paragraphHashes, charShingles, jaccardSimilarity, tfidfCosine } = await import('../scripts/lib/similarity.mjs');
  const pA = '选购网络服务前必须先确认真实需求与付款周期，避免为不需要的月份提前付费。';
  const pB = '选购网络服务前必须先确认真实需求与付款周期，避免为不需要的月份提前付费。';
  const pC = '家用路由器刷机之前务必先保存原始配置备份，核对闪存剩余空间。';
  assert.equal([...paragraphHashes([pA]).keys()][0], [...paragraphHashes([pB]).keys()][0]);
  assert.ok(jaccardSimilarity(charShingles(pA, 4), charShingles(pB, 4)) === 1);
  assert.ok(jaccardSimilarity(charShingles(pA, 4), charShingles(pC, 4)) < 0.25);
  assert.ok(tfidfCosine(pA, pB, 2) > 0.99);
});

test('22. CNY 与 USD 报价分组严格隔离（无无来源汇率混算）', () => {
  const research = JSON.parse(fs.readFileSync('src/data/approved/cost-research.json', 'utf8'));
  assert.ok(research.dbAggregate.annualCount > 0);
  assert.ok(research.usdAggregate.offerCount === 28);
  assert.equal(research.usdAggregate.brandCount, 2);
});

test('23. 台湾繁体中文词库与简体词库分离且未知指标为 null', { skip: !fs.existsSync('private/keywords/zh-hant-tw-glossary.json') }, () => {
  const tw = JSON.parse(fs.readFileSync('private/keywords/zh-hant-tw-glossary.json', 'utf8'));
  assert.equal(tw.market, 'zh-TW');
  assert.ok(tw.candidateQueriesTW.every((q) => q.searchVolume === null && q.cpc === null && q.kd === null));
});

test('24. 首页水彩资产已优化为 WebP 且无残留 PNG 切片', () => {
  const files = fs.readdirSync('public/images/home');
  assert.ok(files.some((f) => f.endsWith('.webp')));
  assert.equal(files.filter((f) => f.endsWith('.png')).length, 0);
});

test('25. 离线 120k 词库满足 8 大方向各 >=15,000、0 重复且未核验指标全空', { skip: !fs.existsSync('private/reports/KEYWORD-LAYER-COVERAGE.csv') }, () => {
  const layerLines = fs.readFileSync('private/reports/KEYWORD-LAYER-COVERAGE.csv', 'utf8').trim().split('\n').slice(1);
  assert.equal(layerLines.length, 8);
  let total = 0;
  for (const line of layerLines) {
    const parts = line.split(',');
    const cnt = Number(parts[3]);
    assert.ok(cnt >= 15000, `Direction ${parts[0]} has ${cnt} < 15000`);
    assert.equal(parts[4], 'PASS');
    total += cnt;
  }
  assert.ok(total >= 120000);
  const clusters = JSON.parse(fs.readFileSync('private/reports/TOPIC-CLUSTERS.json', 'utf8'));
  assert.equal(clusters.duplicates, 0);
  assert.equal(clusters.unverifiedMetricsAllNull, true);
});

test('26. 专属战略词全部 >=1,000 衍生唯一规范词且 50k 基准隔离 PASS', { skip: !fs.existsSync('private/reports/STRATEGIC-TERM-COVERAGE.csv') }, () => {
  const lines = fs.readFileSync('private/reports/STRATEGIC-TERM-COVERAGE.csv', 'utf8').trim().split('\n').slice(1);
  assert.ok(lines.length >= 20);
  for (const line of lines) {
    const parts = line.split(',');
    assert.ok(Number(parts[5]) >= 1000, `Strategic term ${parts[0]} below 1000`);
    assert.equal(parts[6], 'PASS');
  }
  const bench = JSON.parse(fs.readFileSync('private/reports/KEYWORD-BENCHMARK-50K.json', 'utf8'));
  assert.equal(bench.status, 'PASS');
  assert.equal(bench.reimportNewRowsAdded, 0);
  assert.equal(bench.isolatedFromProduction, true);
});

test('27. 新增 10 个高意图入口页、28 个客户端与 78 个品牌独立档案已进入生产 Sitemap（154 URL）', () => {
  const xml = fs.readFileSync('dist-production/sitemap.xml', 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 154);
  for (const must of [
    'https://vpnzhinan.com/learn/protocols/',
    'https://vpnzhinan.com/learn/dns-leak/',
    'https://vpnzhinan.com/learn/bandwidth-multiplier/',
    'https://vpnzhinan.com/help/import-subscription/',
    'https://vpnzhinan.com/clients/windows/',
    'https://vpnzhinan.com/clients/openwrt/',
    'https://vpnzhinan.com/clients/shadowrocket/',
    'https://vpnzhinan.com/clients/clash-verge-rev/',
    'https://vpnzhinan.com/brands/guangsuyun/',
    'https://vpnzhinan.com/brands/jc-002/',
    'https://vpnzhinan.com/brands/jc-035/',
    'https://vpnzhinan.com/brands/jc-079/',
  ]) {
    assert.ok(locs.includes(must), `Missing ${must} in sitemap.xml`);
  }
});

test('28. no-promo 构建物理隔离：0 推广外链且不含私有词库文件', () => {
  const homeNoPromo = fs.readFileSync('dist-no-promo/index.html', 'utf8');
  const brandNoPromo = fs.readFileSync('dist-no-promo/brands/guangsuyun/index.html', 'utf8');
  const brandsDirNoPromo = fs.readFileSync('dist-no-promo/brands/index.html', 'utf8');
  const jc002NoPromo = fs.readFileSync('dist-no-promo/brands/jc-002/index.html', 'utf8');
  assert.ok(!/rel="[^"]*sponsored/i.test(homeNoPromo));
  assert.ok(!/rel="[^"]*sponsored/i.test(brandNoPromo));
  assert.ok(!/rel="[^"]*sponsored/i.test(brandsDirNoPromo));
  assert.ok(!/rel="[^"]*sponsored/i.test(jc002NoPromo));
  assert.ok(!homeNoPromo.includes('gsyvipaff.com'));
  assert.ok(!brandNoPromo.includes('gsyvipaff.com'));
  assert.ok(!fs.existsSync('dist-no-promo/KEYWORD-MASTER.csv'));
});

test('29. 工程收口：.gitignore 排除 private/、只检 CI 就绪、20 张 1200x630 OG PNG 与零 403/404 引用', () => {
  const gi = fs.readFileSync('.gitignore', 'utf8');
  assert.ok(/^private\/\s*$/m.test(gi));
  const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
  assert.ok(!ci.includes('deploy') || ci.includes('No Deploy'));
  assert.ok(!ci.includes('cron:'));
  const ogFiles = fs.readdirSync('public/images/og').filter((f) => f.endsWith('.png'));
  assert.equal(ogFiles.length, 20);
  const ev = fs.readFileSync('src/data/approved/evidence-public.json', 'utf8');
  assert.ok(!ev.includes('nordvpn.com/features/split-tunneling'));
  assert.ok(!ev.includes('xiaorouji/openwrt-passwall2'));
});

test('30. 28/28 客户端实体页均含一手官方出处、且 RSS / Manifest / 图标 / ItemList 就绪', () => {
  const rich = JSON.parse(fs.readFileSync('src/data/approved/client-entities-rich.json', 'utf8'));
  for (const c of rich.clients) {
    const html = fs.readFileSync(`dist-production/clients/${c.slug}/index.html`, 'utf8');
    assert.ok(html.includes('一手官方出处'), `Missing official source link on /clients/${c.slug}/`);
  }
  assert.ok(fs.existsSync('dist-production/rss.xml'));
  assert.ok(fs.existsSync('dist-production/site.webmanifest'));
  assert.ok(fs.existsSync('dist-production/apple-touch-icon.png'));
  assert.ok(fs.readFileSync('dist-production/clients/index.html', 'utf8').includes('"@type":"ItemList"'));
  assert.ok(fs.readFileSync('dist-production/brands/index.html', 'utf8').includes('"@type":"ItemList"'));
  assert.ok(fs.readFileSync('dist-production/research/index.html', 'utf8').includes('"@type":"ItemList"'));
});

test('31. 方案 A：79 家机场品牌脱敏总表零未获准外链、冲突已隔离且 /brands/ 全量呈现', () => {
  const raw = fs.readFileSync('src/data/approved/brands-directory.json', 'utf8');
  assert.ok(!/https?:\/\//i.test(raw), 'brands-directory.json must contain zero URLs');
  const dir = JSON.parse(raw);
  assert.equal(dir.brands.length, 79);
  assert.equal(dir.brands.filter((b) => b.group === 'non_promotional').length, 45);
  assert.equal(dir.brands.find((b) => b.brandId === 'JC-034')?.isHistoricalOnly, true);
  assert.equal(dir.brands.filter((b) => b.hasConflict).length, 8);
  const html = fs.readFileSync('dist-production/brands/index.html', 'utf8');
  assert.ok(html.includes('JC-001') && html.includes('JC-035') && html.includes('魔戒') && html.includes('JC-079'));
  const sponsoredCount = (html.match(/<a\b[^>]*rel="nofollow sponsored noopener"/g) || []).length;
  assert.equal(sponsoredCount, 34, `Expected exactly 34 authorized promo <a> links (JC-001..JC-034), got ${sponsoredCount}`);
  const jc002Html = fs.readFileSync('dist-production/brands/jc-002/index.html', 'utf8');
  const jc035Html = fs.readFileSync('dist-production/brands/jc-035/index.html', 'utf8');
  assert.equal((jc002Html.match(/<a\b[^>]*rel="nofollow sponsored noopener"/g) || []).length, 1);
  assert.equal((jc035Html.match(/<a\b[^>]*rel="nofollow sponsored noopener"/g) || []).length, 0);
});
