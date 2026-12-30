import type { APIRoute } from 'astro';
import topics from '../data/approved/topics-24.json';
import clientRich from '../data/approved/client-entities-rich.json';
import brandProfiles from '../data/approved/brand-profiles-all.json';
import { SITE_META } from '../lib/evidence/status';
import { isIndexableBuild } from '../lib/seo/schema';

export const GET: APIRoute = () => {
  if (!isIndexableBuild()) {
    // Private preview builds intentionally emit empty urlset (never list noindex pages)
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n`,
      { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
    );
  }

  const staticPaths = [
    { path: '/', lastmod: '2026-12-30' },
    { path: '/guide/how-to-choose-vpn/', lastmod: '2026-12-30' },
    { path: '/tools/', lastmod: '2026-12-30' },
    { path: '/tools/chooser/', lastmod: '2026-12-30' },
    { path: '/tools/cost/', lastmod: '2026-12-30' },
    { path: '/research/', lastmod: '2026-12-30' },
    { path: '/research/usage-cost/', lastmod: '2026-12-30' },
    { path: '/brands/', lastmod: '2026-12-30' },
    { path: '/brands/guangsuyun/', lastmod: '2026-12-30' },
    { path: '/about/', lastmod: '2026-12-30' },
    { path: '/disclosure/', lastmod: '2026-12-30' },
    { path: '/privacy/', lastmod: '2026-12-30' },
    { path: '/contact/', lastmod: '2026-12-30' },
    { path: '/sitemap/', lastmod: '2026-12-30' },
    // High-intent knowledge & billing expansion entries
    { path: '/learn/protocols/', lastmod: '2026-12-30' },
    { path: '/learn/dns-leak/', lastmod: '2026-12-30' },
    { path: '/learn/bandwidth-multiplier/', lastmod: '2026-12-30' },
    { path: '/help/import-subscription/', lastmod: '2026-12-30' },
    // Six OS client platform sub-hubs
    { path: '/clients/windows/', lastmod: '2026-12-30' },
    { path: '/clients/macos/', lastmod: '2026-12-30' },
    { path: '/clients/android/', lastmod: '2026-12-30' },
    { path: '/clients/ios/', lastmod: '2026-12-30' },
    { path: '/clients/linux/', lastmod: '2026-12-30' },
    { path: '/clients/openwrt/', lastmod: '2026-12-30' },
    ...topics.map((t) => ({ path: t.canonicalURL, lastmod: '2026-12-30' })),
    ...clientRich.clients.map((c) => ({ path: c.canonicalPath, lastmod: '2026-12-30' })),
    ...brandProfiles.profiles.map((b) => ({ path: b.canonicalPath, lastmod: '2026-12-30' })),
  ];

  // Deduplicate strictly; NEVER include /search/ or /404.html
  const seen = new Set<string>();
  const unique = staticPaths.filter((item) => {
    if (item.path === '/search/' || item.path === '/404.html') return false;
    if (seen.has(item.path)) return false;
    seen.add(item.path);
    return true;
  });

  const body = unique
    .map(
      (u) =>
        `  <url>\n    <loc>${SITE_META.origin}${u.path}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`
    )
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
};
