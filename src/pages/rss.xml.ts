import type { APIRoute } from 'astro';
import { SITE_META } from '../lib/evidence/status';

const ITEMS = [
  {
    title: 'VPN选购完全指南：从使用需求、机场区别到价格、隐私与购买判断',
    path: '/guide/how-to-choose-vpn/',
    desc: '十章万字原创核心支柱指南，覆盖需求判断、五类工具区别、费用复算、隐私审计与退款止损。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: '新手首次导入订阅避坑：保护链接防泄露与辨别假在线转换站',
    path: '/help/import-subscription/',
    desc: '说明代理订阅链接为何等同访问凭据、如何识别高风险在线转换工具及安全备份流程。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: '协议选型：WireGuard、OpenVPN 与常见代理协议怎么分？',
    path: '/learn/protocols/',
    desc: '横向拆解七类常见 VPN 与代理协议的设计定位、加密层与传输权衡。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: 'DNS 解析与 IPv6 双栈：为什么开了软件还是露馅或打不开？',
    path: '/learn/dns-leak/',
    desc: '定位浏览器安全 DNS 冲突、IPv6 双栈绕行与异常退出残留解析。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: '流量倍率与重置规则：为什么 100 GB 有时只够用 30 GB？',
    path: '/learn/bandwidth-multiplier/',
    desc: '区分实际传输与已计费量、自然月与 30 天循环刷新及常见后台偷跑元凶。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: '原创研究：不同使用频率与付款周期如何影响实际消费成本',
    path: '/research/usage-cost/',
    desc: '基于项目方确认库 V4.1.1 无冲突 CNY 报价复算 1–12 个月现金流临界点与闲置成本。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
  {
    title: '客户端选型指南：六大平台与 28 款实体核查档案',
    path: '/clients/',
    desc: '按 Windows、macOS、Android、iOS、Linux、OpenWrt 梳理架构、签名与官方仓库出处。',
    pubDate: 'Wed, 30 Dec 2026 08:00:00 +0800',
  },
];

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: APIRoute = () => {
  const xmlItems = ITEMS.map(
    (it) => `    <item>
      <title>${esc(it.title)}</title>
      <link>${SITE_META.origin}${it.path}</link>
      <guid isPermaLink="true">${SITE_META.origin}${it.path}</guid>
      <description>${esc(it.desc)}</description>
      <pubDate>${it.pubDate}</pubDate>
    </item>`
  ).join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(SITE_META.brandZh)}（${esc(SITE_META.brandEn)}）</title>
    <link>${SITE_META.origin}/</link>
    <description>${esc(SITE_META.tagline)} 原创需求判断、消费选购、技术知识及研究平台。</description>
    <language>zh-Hans</language>
    <atom:link href="${SITE_META.origin}/rss.xml" rel="self" type="application/rss+xml" />
${xmlItems}
  </channel>
</rss>\n`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } }
  );
};
