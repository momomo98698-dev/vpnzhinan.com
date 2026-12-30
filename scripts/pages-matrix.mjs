#!/usr/bin/env node
/**
 * Generate PAGE-KEYWORD-MATRIX, PAGE-DEPTH-MANIFEST, PAGE-UPGRADE-QUEUE, ORIGINAL-CONTRIBUTIONS.
 */
import fs from 'node:fs';

const topics = JSON.parse(fs.readFileSync('src/data/approved/topics-24.json', 'utf8'));
const clientRich = JSON.parse(fs.readFileSync('src/data/approved/client-entities-rich.json', 'utf8'));
const brandProfiles = JSON.parse(fs.readFileSync('src/data/approved/brand-profiles-all.json', 'utf8'));
const upgradeOnly = process.argv.includes('--upgrade-plan');

const extraGuidesAndHubs = [
  { route: '/learn/protocols/', topicId: 'GUIDE-01', displayName: '协议对比', primaryKeyword: 'VPN协议对比', depthLevel: 'A', priority: 'P1', pageType: 'topic_guide', originalContribution: '主流代理与 VPN 协议适用场景与风险对比' },
  { route: '/learn/dns-leak/', topicId: 'GUIDE-02', displayName: 'DNS 泄漏排查', primaryKeyword: 'DNS泄漏', depthLevel: 'A', priority: 'P1', pageType: 'topic_guide', originalContribution: '系统级与浏览器级 DNS 泄漏排查流程' },
  { route: '/learn/bandwidth-multiplier/', topicId: 'GUIDE-03', displayName: '流量倍率解释', primaryKeyword: '机场流量倍率', depthLevel: 'A', priority: 'P1', pageType: 'topic_guide', originalContribution: '实传流量与计费流量防重复乘倍计算' },
  { route: '/help/import-subscription/', topicId: 'HELP-02', displayName: '订阅导入教程', primaryKeyword: '订阅链接导入', depthLevel: 'A', priority: 'P1', pageType: 'help_guide', originalContribution: '通用客户端订阅导入与秘密保护说明' },
  { route: '/clients/windows/', topicId: 'OS-WIN', displayName: 'Windows 客户端', primaryKeyword: 'Windows代理客户端', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'Windows 系统兼容客户端汇总' },
  { route: '/clients/macos/', topicId: 'OS-MAC', displayName: 'macOS 客户端', primaryKeyword: 'macOS代理客户端', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'macOS 系统兼容客户端汇总' },
  { route: '/clients/android/', topicId: 'OS-AND', displayName: 'Android 客户端', primaryKeyword: 'Android代理客户端', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'Android 系统兼容客户端汇总' },
  { route: '/clients/ios/', topicId: 'OS-IOS', displayName: 'iOS 客户端', primaryKeyword: 'iOS代理客户端', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'iOS 系统兼容客户端汇总' },
  { route: '/clients/linux/', topicId: 'OS-LIN', displayName: 'Linux 客户端', primaryKeyword: 'Linux代理客户端', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'Linux 系统兼容客户端汇总' },
  { route: '/clients/openwrt/', topicId: 'OS-OWRT', displayName: 'OpenWrt 客户端', primaryKeyword: 'OpenWrt代理插件', depthLevel: 'A', priority: 'P1', pageType: 'platform_hub', originalContribution: 'OpenWrt 路由端插件汇总' },
];

const coreRoutes = [
  { route: '/', topicId: 'HOME', displayName: '首页', primaryKeyword: '我真的需要VPN吗', depthLevel: 'S+', priority: 'P0', pageType: 'hub_map', originalContribution: 'Plan A V1.1 绿色地图探索首页与五维判断起点' },
  { route: '/guide/how-to-choose-vpn/', topicId: 'PILLAR', displayName: 'VPN选购完全指南', primaryKeyword: 'VPN选购指南', depthLevel: 'S++', priority: 'P0', pageType: 'pillar_guide', originalContribution: '十章原创万字核心支柱（独立验收 ≥10,000 有效汉字）' },
  { route: '/tools/', topicId: 'TOOLS', displayName: '工具中心', primaryKeyword: 'VPN工具', depthLevel: 'A', priority: 'P0', pageType: 'tool_hub', originalContribution: '纯本地运行、零商业权重工具集' },
  { route: '/tools/chooser/', topicId: 'TOOL-01', displayName: 'VPN类型向导', primaryKeyword: 'VPN类型选择', depthLevel: 'S+', priority: 'P0', pageType: 'interactive_tool', originalContribution: '透明规则引擎 v1.1.0，支持暂不购买与企业授权分支' },
  { route: '/tools/cost/', topicId: 'TOOL-02', displayName: 'VPN费用试算器', primaryKeyword: 'VPN费用计算', depthLevel: 'S+', priority: 'P0', pageType: 'interactive_tool', originalContribution: '首付/折算/实际月成本/流量倍率防重复计算' },
  { route: '/research/', topicId: 'RES', displayName: '原创研究总览', primaryKeyword: 'VPN研究', depthLevel: 'A', priority: 'P1', pageType: 'research_hub', originalContribution: '可复算研究与性能未测声明' },
  { route: '/research/usage-cost/', topicId: 'RES-01', displayName: '使用频率与消费成本研究', primaryKeyword: 'VPN实际消费成本', depthLevel: 'S+', priority: 'P0', pageType: 'research_report', originalContribution: 'RES-2026-USAGE-COST-01 含 CSV 与复算图 G13/G15' },
  { route: '/brands/', topicId: 'BRANDS', displayName: '品牌资料入口', primaryKeyword: '机场品牌资料', depthLevel: 'A', priority: 'P1', pageType: 'directory', originalContribution: '79 家私有入库治理与公开边界说明' },
  { route: '/brands/guangsuyun/', topicId: 'JC-001', displayName: '光速云品牌档案', primaryKeyword: '光速云', depthLevel: 'S', priority: 'P0', pageType: 'brand_profile', originalContribution: 'JC-001 7 档套餐、AMM 排除规则与未知项披露' },
  { route: '/about/', topicId: 'ABOUT', displayName: '关于本站', primaryKeyword: 'VPN指南', depthLevel: 'B', priority: 'P1', pageType: 'governance', originalContribution: '区分 vpnzhinan.my 同名风险声明' },
  { route: '/disclosure/', topicId: 'DISC', displayName: '推广披露', primaryKeyword: 'VPN指南推广披露', depthLevel: 'B', priority: 'P1', pageType: 'governance', originalContribution: '推广隔离与非推广永久保护' },
  { route: '/privacy/', topicId: 'PRIV', displayName: '隐私说明', primaryKeyword: 'VPN指南隐私说明', depthLevel: 'B', priority: 'P1', pageType: 'governance', originalContribution: '纯静态零收集说明' },
  { route: '/contact/', topicId: 'CONT', displayName: '联系与纠错', primaryKeyword: 'VPN指南纠错', depthLevel: 'B', priority: 'P1', pageType: 'governance', originalContribution: 'Telegram @XXFF555333 纠错渠道' },
  { route: '/sitemap/', topicId: 'SITEMAP', displayName: 'HTML网站地图', primaryKeyword: '网站地图', depthLevel: 'B', priority: 'P2', pageType: 'navigation', originalContribution: '全站结构化链接目录' },
];

const matrix = [
  ...coreRoutes.map((r) => ({ ...r, canonicalURL: r.route, isIndexable: true, includeInSitemap: true })),
  ...extraGuidesAndHubs.map((r) => ({ ...r, canonicalURL: r.route, isIndexable: true, includeInSitemap: true })),
  ...topics.map((t) => ({
    topicId: t.topicId,
    groupId: t.groupId,
    displayName: t.displayName,
    canonicalURL: t.canonicalURL,
    primaryKeyword: t.primaryKeyword,
    secondaryKeywords: t.secondaryKeywords,
    depthLevel: t.depthLevel,
    priority: t.priority,
    pageType: t.pageType,
    originalContribution: t.originalContribution,
    reviewStatus: t.reviewStatus,
    isIndexable: true,
    includeInSitemap: true,
  })),
  ...clientRich.clients.map((c) => ({
    topicId: `CLI-${c.slug.toUpperCase()}`,
    displayName: c.name,
    canonicalURL: c.canonicalPath,
    primaryKeyword: `${c.name}客户端`,
    depthLevel: 'B',
    priority: 'P1',
    pageType: 'client_entity',
    originalContribution: `${c.name} 官方出处核验与平台兼容档案`,
    isIndexable: true,
    includeInSitemap: true,
  })),
  ...brandProfiles.profiles.map((b) => ({
    topicId: b.brandId,
    displayName: `${b.name}（${b.brandId}）`,
    canonicalURL: b.canonicalPath,
    primaryKeyword: `${b.name}套餐`,
    depthLevel: 'B',
    priority: b.group === 'promo_group' ? 'P1' : 'P2',
    pageType: 'brand_profile',
    originalContribution: `${b.brandId} 套餐快照、周期跨度、冲突冻结与核对要点`,
    isIndexable: true,
    includeInSitemap: true,
  })),
];

fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/PAGE-KEYWORD-MATRIX.json', JSON.stringify({ updatedAt: '2026-12-30', totalIndexablePages: matrix.length, nonIndexableUtilityPages: ['/search/', '/404.html'], matrix }, null, 2));
fs.writeFileSync('reports/PAGE-DEPTH-MANIFEST.json', JSON.stringify({
  updatedAt: '2026-12-30',
  byDepth: matrix.reduce((acc, p) => ((acc[p.depthLevel] = (acc[p.depthLevel] || 0) + 1), acc), {}),
  topics24Count: topics.length,
}, null, 2));
fs.writeFileSync('reports/ORIGINAL-CONTRIBUTIONS.json', JSON.stringify({
  updatedAt: '2026-12-30',
  items: matrix.map((m) => ({ url: m.canonicalURL, topicId: m.topicId, originalContribution: m.originalContribution })),
}, null, 2));

const upgradeQueue = [
  { queueId: 'UP-01', url: '/pricing/', priority: 'P1', reason: '补充 USD 与 CNY 分币种真实核验后扩展报价样本', status: 'queued' },
  { queueId: 'UP-02', url: '/clients/', priority: 'P1', reason: '按官方仓库发布记录补证六平台独立实机核验表', status: 'queued' },
  { queueId: 'UP-03', url: '/brands/guangsuyun/', priority: 'P1', reason: '如获授权测试环境，补入可比晚高峰实测样本并复核退款政策', status: 'blocked_no_env' },
  { queueId: 'UP-04', url: '/use/light/', priority: 'P2', reason: '待有授权 SERP 后补充台湾繁体术语对照版本', status: 'queued' },
];
fs.writeFileSync('reports/PAGE-UPGRADE-QUEUE.json', JSON.stringify({ updatedAt: '2026-12-30', queue: upgradeQueue }, null, 2));

console.log(`[pages:matrix] ${upgradeOnly ? 'Upgrade plan' : 'Full matrix'} written: ${matrix.length} indexable routes + 2 noindex utility routes.`);
