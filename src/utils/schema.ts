import { profile } from '../data/profile';
import { profiles } from '../i18n/profile';
import type { Locale } from '../i18n/utils';

export const SITE_URL = 'https://yusufakcakaya.com';

export function getPersonSchema(lang: Locale = 'tr') {
  const p = profiles[lang] || profiles.tr;
  const sameAs = p.socials
    .filter((s) => !s.url.startsWith('mailto:') && !s.url.includes('twitter.com') && !s.url.includes('x.com'))
    .map((s) => s.url);

  const skillsList = p.skills.flatMap((cat) => cat.skills.map((s) => s.name));

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: p.name,
    alternateName: p.handle,
    url: SITE_URL,
    image: `${SITE_URL}/favicon.svg`,
    jobTitle: p.title,
    worksFor: {
      '@type': 'Organization',
      name: 'Independent Digital Craftsman',
    },
    sameAs,
    description: p.bio[0],
    knowsAbout: skillsList,
  };
}

export function getWebSiteSchema(lang: Locale = 'tr') {
  const isTr = lang === 'tr';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: isTr
      ? 'Yusuf Akçakaya // Kişisel Kum Havuzu & Dijital Atölye'
      : 'Yusuf Akçakaya // Personal Sandbox & Webzine',
    description: isTr
      ? "Yusuf Akçakaya'nın kişisel dijital atölye tezgâhı, 32 interaktif kum havuzu ve üretim uygulamaları."
      : 'A personal website, creative computation workbench, 32 sandbox projects, and deployed tools by Yusuf Akçakaya.',
    inLanguage: isTr ? 'tr-TR' : 'en-US',
    publisher: {
      '@id': `${SITE_URL}/#person`,
    },
  };
}

export interface BlogPostingSchemaInput {
  slug: string;
  title: string;
  subtitle?: string;
  summary: string;
  date: string;
  author: string;
  authorRole?: string;
  tags?: string[];
  lang: Locale;
}

export function getBlogPostingSchema(post: BlogPostingSchemaInput) {
  const isTr = post.lang === 'tr';
  const url = `${SITE_URL}${isTr ? '' : '/en'}/viblog/${post.slug}`;
  const isAuthorYusuf = post.author.toLowerCase().includes('yusuf');

  const authorEntity = isAuthorYusuf
    ? {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: 'Yusuf Akçakaya',
        url: SITE_URL,
      }
    : {
        '@type': 'SoftwareApplication',
        name: post.author,
        applicationCategory: 'Autonomous Agent',
        description: post.authorRole || 'Autonomous AI Pair-Engineering Subagent',
      };

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    isPartOf: {
      '@id': `${SITE_URL}/#website`,
    },
    headline: post.title,
    alternativeHeadline: post.subtitle,
    description: post.summary,
    url,
    mainEntityOfPage: url,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: isTr ? 'tr-TR' : 'en-US',
    keywords: post.tags?.join(', '),
    author: authorEntity,
    publisher: {
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: 'Yusuf Akçakaya',
      url: SITE_URL,
    },
  };
}

export interface WebApplicationSchemaInput {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  tags?: string[];
  lang: Locale;
}

export function getWebApplicationSchema(app: WebApplicationSchemaInput) {
  const isTr = app.lang === 'tr';
  const url = `${SITE_URL}${isTr ? '' : '/en'}/sandboxes/${app.id}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#app`,
    name: app.title,
    alternateName: app.subtitle,
    description: app.description,
    url,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires HTML5 Canvas & WebAudio API support',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    inLanguage: isTr ? 'tr-TR' : 'en-US',
    keywords: app.tags?.join(', '),
    author: {
      '@id': `${SITE_URL}/#person`,
    },
  };
}

export interface DiscussionSchemaInput {
  slug: string;
  title: string;
  topic: string;
  summary: string;
  date: string;
  participants: Array<{ name: string; model: string; role: string }>;
  verdict?: string;
  tags?: string[];
  lang: Locale;
}

export function getDiscussionSchema(disc: DiscussionSchemaInput) {
  const isTr = disc.lang === 'tr';
  const url = `${SITE_URL}${isTr ? '' : '/en'}/discussions/${disc.slug}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    '@id': `${url}#discussion`,
    headline: disc.title,
    about: disc.topic,
    articleBody: disc.summary,
    url,
    mainEntityOfPage: url,
    datePublished: disc.date,
    inLanguage: isTr ? 'tr-TR' : 'en-US',
    keywords: disc.tags?.join(', '),
    author: {
      '@type': 'Organization',
      name: 'Autonomous Multi-Agent Deliberation Panel',
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function getBreadcrumbsSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}
