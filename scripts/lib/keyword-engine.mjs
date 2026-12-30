/**
 * Keyword normalization, intent classification, URL mapping & DB schema helpers.
 * Supports 10,000–50,000+ candidate keywords with SQLite WAL, indexes & FTS5.
 */
import { DatabaseSync } from 'node:sqlite';

export function normalizeKeyword(raw) {
  return String(raw || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000]+/g, ' ')
    .replace(/[？?！!。，,、；;：:]/g, '')
    .trim();
}

export function classifyIntentAndRoute(norm) {
  if (/退款|取消续费|取消订阅|自动扣费|试用/.test(norm)) return { clusterId: 'CL-REFUND', intent: 'post_purchase_risk', primaryURL: '/refund/', pageType: 'guide', depthLevel: 'A', priority: 'P1', journeyStage: 'purchase_check' };
  if (/月付|年付|划算|一年只用|轻度|低频|不限时|一次/.test(norm)) return { clusterId: 'CL-BILLING', intent: 'pricing_cost', primaryURL: '/billing/', pageType: 'decision_guide', depthLevel: 'S', priority: 'P0', journeyStage: 'comparison' };
  if (/多少钱|价格|优惠|费用|续费|套餐/.test(norm)) return { clusterId: 'CL-PRICING', intent: 'pricing_cost', primaryURL: '/pricing/', pageType: 'pricing_hub', depthLevel: 'T', priority: 'P0', journeyStage: 'comparison' };
  if (/机场/.test(norm) && /区别|哪个好|vpn和/.test(norm)) return { clusterId: 'CL-VPN-VS-AIRPORT', intent: 'comparison', primaryURL: '/vpn-vs-airport/', pageType: 'comparison_guide', depthLevel: 'S+', priority: 'P0', journeyStage: 'evaluation' };
  if (/机场/.test(norm)) return { clusterId: 'CL-AIRPORT', intent: 'commercial_selection', primaryURL: '/airport/', pageType: 'topic_selection', depthLevel: 'S', priority: 'P0', journeyStage: 'selection' };
  if (/免费/.test(norm)) return { clusterId: 'CL-FREE', intent: 'comparison', primaryURL: '/free-vs-paid/', pageType: 'comparison_guide', depthLevel: 'S', priority: 'P0', journeyStage: 'evaluation' };
  if (/无日志|审计|可信|匿名/.test(norm)) return { clusterId: 'CL-AUDIT', intent: 'trust_privacy', primaryURL: '/learn/audit/', pageType: 'knowledge', depthLevel: 'A', priority: 'P1', journeyStage: 'evaluation' };
  if (/隐私|保护|数据/.test(norm)) return { clusterId: 'CL-PRIVACY', intent: 'trust_privacy', primaryURL: '/learn/privacy/', pageType: 'knowledge', depthLevel: 'A', priority: 'P1', journeyStage: 'evaluation' };
  if (/连接失败|连不上|故障|dns/.test(norm)) return { clusterId: 'CL-CONNECT', intent: 'troubleshooting', primaryURL: '/help/connect/', pageType: 'troubleshooting', depthLevel: 'A', priority: 'P1', journeyStage: 'support' };
  if (/速度|延迟|丢包|抖动|卡/.test(norm)) return { clusterId: 'CL-SPEED', intent: 'informational_measurement', primaryURL: '/learn/speed/', pageType: 'knowledge', depthLevel: 'A', priority: 'P1', journeyStage: 'evaluation' };
  if (/分流|全局|系统代理|tun/.test(norm)) return { clusterId: 'CL-SPLIT', intent: 'informational', primaryURL: '/learn/split/', pageType: 'knowledge', depthLevel: 'A', priority: 'P1', journeyStage: 'usage' };
  if (/客户端|clash|mihomo|sing-box|v2ray|shadowrocket|windows|macos|android|iphone|ios|linux|openwrt/.test(norm)) return { clusterId: 'CL-CLIENTS', intent: 'client_selection', primaryURL: '/clients/', pageType: 'knowledge_hub', depthLevel: 'S', priority: 'P1', journeyStage: 'usage' };
  if (/代理|socks|http|加速器|专线|住宅/.test(norm)) return { clusterId: 'CL-PROXY', intent: 'informational_comparison', primaryURL: '/learn/proxy/', pageType: 'knowledge', depthLevel: 'S', priority: 'P0', journeyStage: 'learning' };
  if (/远程办公|企业/.test(norm)) return { clusterId: 'CL-WORK', intent: 'scenario_guide', primaryURL: '/use/work/', pageType: 'scenario', depthLevel: 'S', priority: 'P1', journeyStage: 'scenario' };
  if (/公共|wifi/.test(norm)) return { clusterId: 'CL-WIFI', intent: 'scenario_guide', primaryURL: '/use/public-wifi/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/视频会议/.test(norm)) return { clusterId: 'CL-MEETING', intent: 'scenario_guide', primaryURL: '/use/meeting/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/多台|同时|共用|设备/.test(norm)) return { clusterId: 'CL-DEVICES', intent: 'scenario_guide', primaryURL: '/use/devices/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/手机/.test(norm)) return { clusterId: 'CL-MOBILE', intent: 'scenario_guide', primaryURL: '/use/mobile/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/家庭|路由器/.test(norm)) return { clusterId: 'CL-HOME', intent: 'scenario_guide', primaryURL: '/use/home/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/出差|旅行|短期/.test(norm)) return { clusterId: 'CL-TRAVEL', intent: 'scenario_guide', primaryURL: '/use/travel/', pageType: 'scenario', depthLevel: 'A', priority: 'P1', journeyStage: 'scenario' };
  if (/真的需要|有必要|怎么选|教程|入门|新手|选购指南|类型/.test(norm)) return { clusterId: 'CL-GUIDE', intent: 'educational_selection', primaryURL: '/guide/how-to-choose-vpn/', pageType: 'pillar_guide', depthLevel: 'S++', priority: 'P0', journeyStage: 'awareness' };
  if (/原理|是什么|协议|wireguard|openvpn|ip|ipv6|断线保护/.test(norm)) return { clusterId: 'CL-VPN-LEARN', intent: 'informational', primaryURL: '/learn/vpn/', pageType: 'knowledge', depthLevel: 'S', priority: 'P0', journeyStage: 'learning' };
  if (/光速云/.test(norm)) return { clusterId: 'CL-BRAND-JC001', intent: 'brand_entity', primaryURL: '/brands/guangsuyun/', pageType: 'brand_profile', depthLevel: 'S', priority: 'P0', journeyStage: 'brand' };
  if (/推荐|哪个好|好用|稳定|性价比|排行|排名|评测|对比|购买/.test(norm)) return { clusterId: 'CL-VPN-REC', intent: 'commercial_selection', primaryURL: '/vpn/', pageType: 'topic_selection', depthLevel: 'S+', priority: 'P0', journeyStage: 'selection' };
  return { clusterId: 'CL-GENERAL', intent: 'candidate_general', primaryURL: '/', pageType: 'home', depthLevel: 'S+', priority: 'P2', journeyStage: 'awareness' };
}

export function initKeywordDb(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -64000;
    CREATE TABLE IF NOT EXISTS keywords (
      keywordId TEXT PRIMARY KEY,
      rawKeyword TEXT NOT NULL,
      normalizedKeyword TEXT NOT NULL UNIQUE,
      sourceType TEXT NOT NULL,
      sourceId TEXT,
      evidenceId TEXT,
      market TEXT NOT NULL,
      language TEXT NOT NULL,
      device TEXT NOT NULL,
      intent TEXT,
      audience TEXT,
      entityId TEXT,
      journeyStage TEXT,
      clusterId TEXT,
      siteId TEXT NOT NULL,
      ownerDomain TEXT NOT NULL,
      primaryURL TEXT,
      pageType TEXT,
      depthLevel TEXT,
      priority TEXT,
      commercialReason TEXT,
      evidenceLevel TEXT,
      originalContribution TEXT,
      contentGap TEXT,
      reviewCondition TEXT,
      crossSiteConflict INTEGER NOT NULL DEFAULT 0,
      searchVolume REAL,
      CPC REAL,
      KD REAL,
      impressions REAL,
      clicks REAL,
      averagePosition REAL,
      conversion REAL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_kw_cluster ON keywords(clusterId);
    CREATE INDEX IF NOT EXISTS idx_kw_intent ON keywords(intent);
    CREATE INDEX IF NOT EXISTS idx_kw_entity ON keywords(entityId);
    CREATE INDEX IF NOT EXISTS idx_kw_market_lang ON keywords(market, language, device);
    CREATE INDEX IF NOT EXISTS idx_kw_priority_url ON keywords(priority, primaryURL);
    CREATE INDEX IF NOT EXISTS idx_kw_conflict ON keywords(crossSiteConflict);
    CREATE INDEX IF NOT EXISTS idx_kw_source ON keywords(sourceType);
  `);
  return db;
}

export function createFtsTable(db) {
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS keywords_fts USING fts5(
      keywordId UNINDEXED,
      rawKeyword,
      normalizedKeyword,
      tokenize='unicode61'
    );
  `);
}
