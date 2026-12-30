#!/usr/bin/env node
/**
 * Generate:
 *   - 20 custom 1200x630 PNG OG images via sharp (public/images/og/*.png)
 *   - Mobile app icons via sharp: apple-touch-icon.png (180x180), icon-192.png, icon-512.png
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const outDir = path.resolve('public/images/og');
fs.mkdirSync(outDir, { recursive: true });

const CARDS = [
  { file: 'home.png', badge: 'VPN指南 · vpnzhinan.com', title: '我真的需要 VPN 吗？', sub: '从使用目的、预算与隐私出发 · 找到适合你的方案' },
  { file: 'pillar.png', badge: 'S++ 万字核心支柱', title: 'VPN 选购完全指南', sub: '需求判断 · 机场区别 · 实际成本 · 隐私审计 · 退款核对' },
  { file: 'chooser.png', badge: '纯本地工具 · 零推广权重', title: 'VPN 类型向导', sub: '10 项需求分支 · 保留无需购买与单位网络结论' },
  { file: 'cost.png', badge: '消费核算工具', title: 'VPN 费用与倍率试算器', sub: '首付现金 · 折算月均 · 实际月成本 · 防重复乘倍率' },
  { file: 'research.png', badge: '原创可复算研究 · CSV', title: '使用频率与实际消费成本', sub: 'RES-2026-USAGE-COST-01 · CNY / USD 严格分币种统计' },
  { file: 'brands.png', badge: '品牌资料档案 · 未实测', title: '光速云与 79 家库治理', sub: '资料已确认 · 14 条冲突已冻结 · 商业披露独立隔离' },
  { file: 'clients.png', badge: '六大平台 · 28 款实体', title: '客户端选型与排障档案', sub: 'Windows · macOS · Android · iOS · Linux · OpenWrt' },
  { file: 'vpn-vs-airport.png', badge: 'S+ 核心对比', title: 'VPN 与机场六维度区别', sub: '服务方式 · 客户端 · 计费 · 隐私审计 · 退款与责任' },
  { file: 'pricing.png', badge: 'T / P0 价格口径', title: 'VPN 套餐价格与首付复算', sub: '分清折算月均与真实月付 · 含 CNY/USD 独立中位数' },
  { file: 'protocols.png', badge: '知识导读 · 高意图入口', title: '协议、DNS 与流量倍率', sub: 'WireGuard · OpenVPN · Shadowsocks · Trojan · Hysteria2' },
  // Topic-specific OG images
  { file: 'vpn.png', badge: 'A01 · S+ / P0 选购专题', title: 'VPN 推荐与按需筛选', sub: '拒绝盲目排榜 · 五步先定类型再核对证据' },
  { file: 'airport.png', badge: 'A02 · S / P0 选购专题', title: '机场推荐与适用边界', sub: '区分折算与首付 · 读懂倍率与冲突冻结' },
  { file: 'free-vs-paid.png', badge: 'A04 · S / P0 对比专题', title: '免费 VPN 与付费区别', sub: '拆穿无限免费陷阱 · 识别试用自动扣费风险' },
  { file: 'billing.png', badge: 'A06 · S / P0 账期分析', title: 'VPN 月付与年付临界点', sub: '用实际使用月数算清闲置预付成本与风险折价' },
  { file: 'refund.png', badge: 'A07 · A / P1 售后核对', title: '退款条件与取消续费', sub: 'App Store · Google Play · 网页直购 · 加密支付分流' },
  { file: 'methodology.png', badge: 'A08 · S / P0 证据规范', title: 'VPN 评测方法与标准', sub: '公开样本口径 · 商业披露隔离 · 未测如实留白' },
  { file: 'light.png', badge: 'B08 · S / P0 场景专题', title: '轻度低频使用怎么买？', sub: '对比可停月付 · 小额年付 · 一次性总量包真实成本' },
  { file: 'privacy.png', badge: 'C05 · A / P1 隐私解读', title: '隐私政策与身份痕迹', sub: '无日志不是隐身斗篷 · 拆解元数据与账号关联' },
  { file: 'audit.png', badge: 'C06 · A / P1 审计核查', title: '第三方日志审计 5 项清单', sub: '区分自我声明与独立报告 · 留意范围与复审日期' },
  { file: 'connect.png', badge: 'C07 / 导入避坑 · 排障', title: '连接失败与订阅导入安全', sub: '先本地后配置 · 保护订阅链接远离假转换站' },
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildSvg({ badge, title, sub }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FCF9EF"/>
      <stop offset="65%" stop-color="#F2F0E2"/>
      <stop offset="100%" stop-color="#DBEAD7"/>
    </linearGradient>
    <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2E7043"/>
      <stop offset="100%" stop-color="#14532D"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <path d="M0 510 Q240 410 520 480 T1200 430 L1200 630 L0 630 Z" fill="#C9DFC5" opacity="0.7"/>
  <path d="M0 555 Q340 470 680 535 T1200 490 L1200 630 L0 630 Z" fill="url(#hill1)" opacity="0.92"/>
  <path d="M840 160 Q930 110 1030 155 T1170 210" fill="none" stroke="#FACC15" stroke-width="6" stroke-dasharray="14 10" stroke-linecap="round" opacity="0.85"/>
  <rect x="34" y="34" width="1132" height="562" rx="28" fill="none" stroke="#14532D" stroke-opacity="0.16" stroke-width="3"/>
  <g transform="translate(88 86)">
    <polygon points="34,0 44,24 68,34 44,44 34,68 24,44 0,34 24,24" fill="#14532D"/>
    <polygon points="34,6 40,28 62,34 40,40 34,62 28,40 6,34 28,28" fill="#FACC15"/>
    <circle cx="34" cy="34" r="6" fill="#14532D"/>
  </g>
  <text x="176" y="118" font-family="PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif" font-size="30" font-weight="800" fill="#10291D">VPN指南</text>
  <text x="176" y="146" font-family="sans-serif" font-size="18" font-weight="600" fill="#3B6244">VPN Compass · vpnzhinan.com</text>
  <rect x="88" y="196" width="420" height="44" rx="22" fill="#FACC15"/>
  <text x="114" y="226" font-family="PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif" font-size="22" font-weight="800" fill="#10291D">${esc(badge)}</text>
  <text x="88" y="328" font-family="PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif" font-size="64" font-weight="900" fill="#10291D">${esc(title)}</text>
  <rect x="88" y="348" width="260" height="10" rx="5" fill="#FACC15"/>
  <text x="88" y="410" font-family="PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif" font-size="28" font-weight="600" fill="#2A4431">${esc(sub)}</text>
  <text x="88" y="578" font-family="PingFang SC, Hiragino Sans GB, Noto Sans CJK SC, sans-serif" font-size="22" font-weight="700" fill="#FCF9EF">像旅行一样，找到适合你的 VPN 方案 · 独立核验 · 商业披露透明</text>
  <text x="1112" y="578" text-anchor="end" font-family="sans-serif" font-size="20" font-weight="700" fill="#FACC15">https://vpnzhinan.com</text>
</svg>`;
}

for (const c of CARDS) {
  const svgBuf = Buffer.from(buildSvg(c));
  await sharp(svgBuf).png({ compressionLevel: 9, palette: true }).resize(1200, 630).toFile(path.join(outDir, c.file));
}

// Generate crisp compass app icons (180x180, 192x192, 512x512)
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="108" fill="#14532D"/>
  <circle cx="256" cy="256" r="184" fill="#FCF9EF" opacity="0.1"/>
  <polygon points="256,64 312,200 448,256 312,312 256,448 200,312 64,256 200,200" fill="#FCF9EF"/>
  <polygon points="256,104 294,218 408,256 294,294 256,408 218,294 104,256 218,218" fill="#FACC15"/>
  <circle cx="256" cy="256" r="34" fill="#14532D"/>
</svg>`;
const iconBuf = Buffer.from(iconSvg);
await sharp(iconBuf).resize(180, 180).png({ compressionLevel: 9 }).toFile(path.resolve('public/apple-touch-icon.png'));
await sharp(iconBuf).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.resolve('public/icon-192.png'));
await sharp(iconBuf).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.resolve('public/icon-512.png'));

console.log(`[og:generate] Generated ${CARDS.length} custom 1200x630 PNG OG images + 3 app icons!`);
