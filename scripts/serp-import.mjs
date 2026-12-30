#!/usr/bin/env node
/**
 * Phase 01 — SERP Snapshots, Competitors, Algorithm Events, SEO Experiments,
 * Site Registry & Keyword Ownership Importer (offline, honest status tracking).
 */
import fs from 'node:fs';

fs.mkdirSync('private/serp', { recursive: true });
fs.mkdirSync('private/evidence', { recursive: true });
fs.mkdirSync('reports', { recursive: true });

const snapshots = [
  {
    snapshotId: 'SNAP-202612-BING-CN-DT-01',
    query: 'VPN推荐',
    engine: 'Bing',
    requestedMarket: 'zh-CN',
    observedMarket: null,
    language: 'zh-Hans',
    device: 'desktop',
    source: 'direct_public_check_prior_session',
    time: '2026-12-27T00:00:00+08:00',
    timezone: 'Asia/Shanghai',
    targetDepth: 10,
    actualDepth: 0,
    completeness: 'BLOCKED',
    failureReason: '直接分市场访问未取得可核实的正常结果顺序',
    evidencePath: null,
  },
  {
    snapshotId: 'SNAP-202612-GOOG-HK-DT-01',
    query: 'VPN推薦',
    engine: 'Google',
    requestedMarket: 'zh-HK',
    observedMarket: null,
    language: 'zh-Hant',
    device: 'desktop',
    source: 'direct_public_check_prior_session',
    time: '2026-12-27T00:00:00+08:00',
    timezone: 'Asia/Hong_Kong',
    targetDepth: 10,
    actualDepth: 0,
    completeness: 'BLOCKED',
    failureReason: '直接分市场访问未取得可核实的正常结果顺序',
    evidencePath: null,
  },
  {
    snapshotId: 'SNAP-202612-GOOG-SG-DT-01',
    query: 'VPN推荐',
    engine: 'Google',
    requestedMarket: 'en-SG/zh-SG',
    observedMarket: null,
    language: 'zh-Hans',
    device: 'desktop',
    source: 'direct_public_check_prior_session',
    time: '2026-12-27T00:00:00+08:00',
    timezone: 'Asia/Singapore',
    targetDepth: 10,
    actualDepth: 0,
    completeness: 'BLOCKED',
    failureReason: '直接分市场访问未取得可核实的正常结果顺序',
    evidencePath: null,
  },
  {
    snapshotId: 'SNAP-202612-GOOG-TW-DT-01',
    query: 'VPN推薦 怎麼選',
    engine: 'Google',
    requestedMarket: 'zh-TW',
    observedMarket: null,
    language: 'zh-Hant',
    device: 'desktop',
    source: 'direct_public_check_prior_session',
    time: '2026-12-27T00:00:00+08:00',
    timezone: 'Asia/Taipei',
    targetDepth: 10,
    actualDepth: 0,
    completeness: 'BLOCKED',
    failureReason: '直接分市场访问未取得可核实的正常结果顺序',
    evidencePath: null,
  },
  {
    snapshotId: 'SNAP-202612-MOB-PENDING',
    query: 'VPN推荐',
    engine: 'Bing/Google',
    requestedMarket: 'multi',
    observedMarket: null,
    language: 'zh-Hans/zh-Hant',
    device: 'mobile',
    source: 'none',
    time: null,
    timezone: null,
    targetDepth: 10,
    actualDepth: 0,
    completeness: 'NOT_RUN',
    failureReason: '移动端分市场采样尚未授权执行',
    evidencePath: null,
  },
];

// Reviewed public reference pages from Phase 01 brief (NOT market Top10 rankings!)
const reviewedResults = [
  {
    resultId: 'RES-REF-01',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://ssd.eff.org/zh-hans/module/choosing-vpn-thats-right-you',
    canonicalUrl: 'https://ssd.eff.org/zh-hans/module/choosing-vpn-thats-right-you',
    host: 'ssd.eff.org',
    title: 'Choosing a VPN That’s Right for You (EFF SSD)',
    snippet: '面向隐私威胁模型的 VPN 选购原则与信任转移说明。',
    displayType: 'organic_web_reference',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'educational_selection',
    ambiguityFlag: null,
    note: '前期阅读代表页，不计作特定市场 Top10 位次。',
  },
  {
    resultId: 'RES-REF-02',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://clash-vpns.com/knowledge/airport-vs-vpn',
    canonicalUrl: 'https://clash-vpns.com/knowledge/airport-vs-vpn',
    host: 'clash-vpns.com',
    title: '机场与 VPN 区别说明',
    snippet: '公开中文页面已覆盖基础服务模式差异。',
    displayType: 'organic_web_reference',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'comparison',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-03',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://protonvpn.com/zh/pricing',
    canonicalUrl: 'https://protonvpn.com/zh/pricing',
    host: 'protonvpn.com',
    title: 'Proton VPN 定价参考',
    snippet: '商业 VPN 月付、年付及长期折扣展示样例。',
    displayType: 'official_pricing',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'commercial_pricing',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-04',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://nordvpn.com/features/split-tunneling/',
    canonicalUrl: 'https://nordvpn.com/features/split-tunneling/',
    host: 'nordvpn.com',
    title: 'Split Tunneling 功能说明',
    snippet: '分流应用概念与适用条件参考。',
    displayType: 'official_doc',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'feature_knowledge',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-05',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://support.apple.com/en-my/118223',
    canonicalUrl: 'https://support.apple.com/en-my/118223',
    host: 'support.apple.com',
    title: 'Apple 订阅管理与取消/退款官方支持',
    snippet: '应用商店内购订阅的取消与退款渠道以平台规则为准。',
    displayType: 'official_support',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'refund_cancellation',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-06',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://vpnzhinan.my/about/',
    canonicalUrl: 'https://vpnzhinan.my/about/',
    host: 'vpnzhinan.my',
    title: 'vpnzhinan.my 关于页（同名品牌风险样本）',
    snippet: '已发现使用相同中文名“VPN指南”，本站须突出 vpnzhinan.com、VPN Compass 与原创指南针标识，严禁暗示关联。',
    displayType: 'brand_collision_risk',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'brand_disambiguation',
    ambiguityFlag: 'SAME_ZH_BRAND_NAME_RISK',
  },
  {
    resultId: 'RES-REF-07',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://vpnhu.com/zh-CN/blog/articles/vpn-privacy-no-logs-compare-2026.html',
    canonicalUrl: 'https://vpnhu.com/zh-CN/blog/articles/vpn-privacy-no-logs-compare-2026.html',
    host: 'vpnhu.com',
    title: 'VPN 隐私与无日志比较文章',
    snippet: '公开内容已涉及无日志审计口径。',
    displayType: 'organic_web_reference',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'privacy_audit',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-08',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://vqvpn.com/zh-CN/blog/articles/vpn-not-working-fix-2026.html',
    canonicalUrl: 'https://vqvpn.com/zh-CN/blog/articles/vpn-not-working-fix-2026.html',
    host: 'vqvpn.com',
    title: 'VPN 无法连接排查参考',
    snippet: '常见故障步骤，本站重点补强停止条件与边界。',
    displayType: 'organic_web_reference',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'troubleshooting',
    ambiguityFlag: null,
  },
  {
    resultId: 'RES-REF-09',
    snapshotId: 'GENERAL-PUBLIC-REVIEW',
    rawUrl: 'https://jichangmom.mom/recommend/clash/',
    canonicalUrl: 'https://jichangmom.mom/recommend/clash/',
    host: 'jichangmom.mom',
    title: 'Clash 客户端与机场推荐参考',
    snippet: '行业常见推荐结构，本站加强消费复算与不购买结果。',
    displayType: 'organic_web_reference',
    displayOrder: null,
    verifiedOrganicRank: null,
    intent: 'client_recommendation',
    ambiguityFlag: null,
  },
];

// Research directions coverage (Prompt Section 03)
const topicDirectionCoverage = [
  { direction: '机场推荐 / 梯子 / 机场评测 / 导航', status: 'CLUES_ONLY', note: '已整理候选意图与私有库，缺分市场 Top10' },
  { direction: 'VPN软件 / 免费付费VPN', status: 'SAMPLED_PUBLIC_ONLY', note: '已阅 EFF/Proton 等公开页，缺分市场快照' },
  { direction: '代理IP / HTTP / SOCKS / 住宅IP / 数据中心IP', status: 'PENDING_EVIDENCE', note: '概念区分纳入 C02，细分市场词待补证' },
  { direction: '网络加速器 / 游戏加速器 / 企业SD-WAN', status: 'CLUES_ONLY', note: '纳入类型向导分支，不虚构评测' },
  { direction: '专线 / 中转 / IEPL / IPLC / BGP / 地区节点', status: 'CLUES_ONLY', note: '引用库内商家标注，严禁冒充物理路径核验' },
  { direction: 'Clash / Mihomo / sing-box / V2Ray', status: 'SAMPLED_PUBLIC_ONLY', note: '已有客户端 V4.1 底稿，仅公开官方可溯源方法' },
  { direction: 'Windows / macOS / Android / iOS / Linux / OpenWrt', status: 'SAMPLED_PUBLIC_ONLY', note: '列入 /clients/ 六平台选型框架' },
  { direction: '测速 / 故障诊断 / DNS / TUN', status: 'PENDING_EVIDENCE', note: '实测数据 BLOCKED（无授权环境），方法论已编写' },
  { direction: 'AI应用 / 流媒体 / 远程办公 / 隐私 / 套餐 / 售后', status: 'SAMPLED_PUBLIC_ONLY', note: '远程办公、隐私审计、套餐成本与退款已落专题' },
  { direction: '同名航空“机场”结果歧义过滤', status: 'SUPPORTED_BY_RULES', note: '已在 serp:diff 中启用歧义标记与行业过滤' },
];

const siteRegistry = [
  { siteId: 'site-vpnzhinan-com', domain: 'vpnzhinan.com', zhName: 'VPN指南', focus: '需求判断、购买前服务类型选择、实际消费成本', status: 'active_local_build' },
  { siteId: 'site-jichangdata-com', domain: 'jichangdata.com', zhName: '机场数据', focus: '套餐数据', status: 'external_no_body_access' },
  { siteId: 'site-jichangpulse-com', domain: 'jichangpulse.com', zhName: '机场脉搏', focus: '稳定性', status: 'external_no_body_access' },
  { siteId: 'site-jiasuce-com', domain: 'jiasuce.com', zhName: '加速测', focus: '设备匹配', status: 'external_no_body_access' },
  { siteId: 'site-jichangbi-com', domain: 'jichangbi.com', zhName: '机场比', focus: '品牌横向比较', status: 'external_no_body_access' },
  { siteId: 'site-jichangwatch-com', domain: 'jichangwatch.com', zhName: '机场观察', focus: '服务变化', status: 'external_no_body_access' },
  { siteId: 'site-banbencha-com', domain: 'banbencha.com', zhName: '版本查', focus: '版本兼容', status: 'external_no_body_access' },
  { siteId: 'site-ipbiji-com', domain: 'ipbiji.com', zhName: 'IP笔记', focus: 'IP地理知识', status: 'external_no_body_access' },
  { siteId: 'site-vpnchecklist-com', domain: 'vpnchecklist.com', zhName: 'VPN选购清单', focus: '试用与购买检查（禁复用六步试用）', status: 'external_no_body_access' },
];

const competitors = reviewedResults.map((r) => ({
  host: r.host,
  sampleUrl: r.canonicalUrl,
  type: r.displayType,
  searchMarketTop10Verified: false,
  ambiguityFlag: r.ambiguityFlag,
  notes: r.snippet,
}));

const algorithmEvents = [
  { eventId: 'ALG-2026-REF-01', engine: 'Google', category: 'core_update_watch', date: null, status: 'monitoring_template_only', note: '无在线自动拉取授权，仅保留本地手工登记结构' },
  { eventId: 'ALG-2026-REF-02', engine: 'Bing', category: 'webmaster_guideline_review', date: '2026-12-30', status: 'guideline_registered', note: '遵循 Bing Webmaster Guidelines，严禁隐藏内容与伪造评分' },
];

const seoExperiments = [
  {
    expId: 'EXP-001',
    siteId: 'site-vpnzhinan-com',
    hypothesis: '将「需求判断 + 消费复算 + 明确不购买结果」置于 /tools/chooser/ 与 /research/usage-cost/ 可提高长尾选购词解答完整度',
    status: 'planned_post_launch',
    startDate: null,
    endDate: null,
    metrics: { impressions: null, clicks: null, ctr: null, avgPosition: null, conversion: null },
    note: '未获 GSC/Bing 授权前所有现场指标保持 null。',
  },
];

const keywordOwnership = [
  { clusterId: 'CL-NEED', intent: '需求判断是否需要VPN', ownerDomain: 'vpnzhinan.com', primaryUrl: '/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
  { clusterId: 'CL-GUIDE', intent: 'VPN选购完全指南', ownerDomain: 'vpnzhinan.com', primaryUrl: '/guide/how-to-choose-vpn/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
  { clusterId: 'CL-COST', intent: 'VPN价格与月付年付实际成本', ownerDomain: 'vpnzhinan.com', primaryUrl: '/pricing/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
  { clusterId: 'CL-BILL', intent: 'VPN月付还是年付划算', ownerDomain: 'vpnzhinan.com', primaryUrl: '/billing/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
  { clusterId: 'CL-DIFF', intent: 'VPN和机场区别', ownerDomain: 'vpnzhinan.com', primaryUrl: '/vpn-vs-airport/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
  { clusterId: 'CL-LIGHT', intent: '轻度低频使用消费试算', ownerDomain: 'vpnzhinan.com', primaryUrl: '/use/light/', status: 'owned_planned', crossSiteConflict: 'NOT_RUN' },
];

const gscTemplate = 'platform,siteId,date,country,device,query,page,impressions,clicks,ctr,averagePosition,source,aggregationLevel\nGoogle Search Console,site-vpnzhinan-com,YYYY-MM-DD,SGP,desktop,VPN推荐,https://vpnzhinan.com/vpn/,,,,,export_template,page_query\n';
const bingTemplate = 'platform,siteId,date,country,device,query,page,impressions,clicks,ctr,averagePosition,source,aggregationLevel\nBing Webmaster Tools,site-vpnzhinan-com,YYYY-MM-DD,CHN,desktop,VPN指南,https://vpnzhinan.com/,,,,,export_template,page_query\n';

fs.writeFileSync('private/serp/serp-snapshots.json', JSON.stringify({ updatedAt: '2026-12-30', snapshots, topicDirectionCoverage }, null, 2));
fs.writeFileSync('private/serp/serp-results.json', JSON.stringify({ updatedAt: '2026-12-30', note: '仅记录代表性公开阅读页，非分市场 Top10', results: reviewedResults }, null, 2));
fs.writeFileSync('private/serp/competitors.json', JSON.stringify({ updatedAt: '2026-12-30', competitors }, null, 2));
fs.writeFileSync('private/serp/algorithm-events.json', JSON.stringify({ updatedAt: '2026-12-30', events: algorithmEvents }, null, 2));
fs.writeFileSync('private/serp/seo-experiments.json', JSON.stringify({ updatedAt: '2026-12-30', experiments: seoExperiments }, null, 2));
fs.writeFileSync('private/serp/site-registry.json', JSON.stringify({ updatedAt: '2026-12-30', sites: siteRegistry }, null, 2));
fs.writeFileSync('private/serp/keyword-ownership.json', JSON.stringify({ updatedAt: '2026-12-30', crossSiteAuditStatus: 'NOT_RUN', ownership: keywordOwnership }, null, 2));
fs.writeFileSync('private/evidence/gsc-template.csv', '\uFEFF' + gscTemplate);
fs.writeFileSync('private/evidence/bing-template.csv', '\uFEFF' + bingTemplate);

fs.writeFileSync('reports/SERP-SNAPSHOTS.json', JSON.stringify({ snapshots, topicDirectionCoverage }, null, 2));
fs.writeFileSync('reports/SERP-RESULTS.json', JSON.stringify({ results: reviewedResults }, null, 2));
fs.writeFileSync('reports/COMPETITORS.json', JSON.stringify({ competitors }, null, 2));
fs.writeFileSync('reports/ALGORITHM-EVENTS.json', JSON.stringify({ events: algorithmEvents }, null, 2));
fs.writeFileSync('reports/SEO-EXPERIMENTS.json', JSON.stringify({ experiments: seoExperiments }, null, 2));
fs.writeFileSync('reports/SITE-REGISTRY.json', JSON.stringify({ sites: siteRegistry }, null, 2));
fs.writeFileSync('reports/KEYWORD-OWNERSHIP.json', JSON.stringify({ crossSiteAuditStatus: 'NOT_RUN', ownership: keywordOwnership }, null, 2));
fs.writeFileSync('reports/CROSS-SITE-AUDIT.json', JSON.stringify({
  status: 'NOT_RUN',
  checkedAt: '2026-12-30',
  reason: '未获授权取得其他 8 个站点（jichangdata.com 等）正文数据，禁止假定跨站查重已通过。',
  thresholdsPlanned: { paragraphHashExactDedup: true, shingleNgramJaccardMax: 0.25, tfidfCosineMax: 0.35 },
  registryCount: siteRegistry.length,
}, null, 2));

console.log('[serp:import] Wrote 7 SERP/registry JSON datasets, GSC/Bing CSV templates, and reports/.');
