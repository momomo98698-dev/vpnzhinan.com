import { SITE_META } from '../evidence/status';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function isIndexableBuild(): boolean {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  const val = proc?.env?.INDEXABLE;
  return val !== 'false';
}

export function buildCanonical(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const withSlash =
    normalized.endsWith('/') || normalized.endsWith('.html') ? normalized : `${normalized}/`;
  return `${SITE_META.origin}${withSlash}`;
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_META.origin}/#website`,
    name: `${SITE_META.brandZh}（${SITE_META.brandEn}）`,
    alternateName: ['VPN指南', 'VPN Compass', 'vpnzhinan.com'],
    url: `${SITE_META.origin}/`,
    inLanguage: 'zh-Hans',
    description:
      '面向全球中文用户的原创 VPN 需求判断、消费选购、实际成本复算、技术知识及研究平台。',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_META.origin}/search/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_META.origin}/#organization`,
    name: `${SITE_META.brandZh}（${SITE_META.brandEn}）`,
    url: `${SITE_META.origin}/`,
    logo: `${SITE_META.origin}/favicon.svg`,
    description:
      '独立运行于 vpnzhinan.com 的需求判断与消费选购研究平台，与其他同名站点无未证明关联。',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'editorial corrections',
      url: `${SITE_META.origin}/contact/`,
    },
  };
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonical(item.path),
    })),
  };
}

export function articleSchema(opts: {
  title: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    mainEntityOfPage: buildCanonical(opts.path),
    inLanguage: 'zh-Hans',
    datePublished: opts.datePublished || SITE_META.updatedAt,
    dateModified: opts.dateModified || SITE_META.updatedAt,
    author: {
      '@type': 'Organization',
      name: `${SITE_META.brandZh}编辑研究组`,
      url: `${SITE_META.origin}/methodology/`,
    },
    publisher: {
      '@id': `${SITE_META.origin}/#organization`,
    },
  };
}

export function faqSchema(items: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function softwareAppSchema(opts: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: opts.name,
    description: opts.description,
    url: buildCanonical(opts.path),
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (Web Browser)',
    isAccessibleForFree: true,
    inLanguage: 'zh-Hans',
  };
}

export function itemListSchema(opts: {
  name: string;
  description: string;
  path: string;
  items: Array<{ name: string; path: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: opts.name,
    description: opts.description,
    url: buildCanonical(opts.path),
    numberOfItems: opts.items.length,
    itemListElement: opts.items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      url: buildCanonical(it.path),
    })),
  };
}

export function datasetSchema(opts: {
  name: string;
  description: string;
  path: string;
  distributionUrl?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: opts.name,
    description: opts.description,
    url: buildCanonical(opts.path),
    inLanguage: 'zh-Hans',
    dateModified: SITE_META.updatedAt,
    creator: {
      '@id': `${SITE_META.origin}/#organization`,
    },
    ...(opts.distributionUrl
      ? {
          distribution: [
            {
              '@type': 'DataDownload',
              encodingFormat: 'text/csv',
              contentUrl: `${SITE_META.origin}${opts.distributionUrl}`,
            },
          ],
        }
      : {}),
  };
}
