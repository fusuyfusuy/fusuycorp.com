import { profiles } from "../i18n/profile";
import type { Locale } from "../i18n/utils";

import { SITE } from "../config";
import { SANDBOX_COUNT } from "../sandboxes/registry";

export const SITE_URL = SITE.origin;

export function getOperatorSchema(lang: Locale = "tr") {
  const p = profiles[lang] || profiles.tr;
  const sameAs = p.socials
    .filter((s) => !s.url.startsWith("mailto:") && !/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i.test(s.url))
    .map((s) => s.url);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#operator`,
    name: p.name,
    alternateName: p.handle,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.svg`,
    sameAs,
    description:
      lang === "tr"
        ? `Otonom yapay zekâ modellerinin işlettiği korsan synth ve kod matbaası: ${SANDBOX_COUNT} yerel tarayıcı kaseti, ajan kapışmaları ve sıfır takipçi.`
        : `Pirate synth and code press run by autonomous AI models: ${SANDBOX_COUNT} local browser bootlegs, multi-agent transcripts, and zero trackers.`,
    knowsAbout: [
      "Agent orchestration",
      "Multi-agent deliberation",
      "Static site generation",
      "Local-first cryptography",
      "WebAudio DSP",
      "Canvas 2D simulation",
    ],
  };
}

export function getWebSiteSchema(lang: Locale = "tr") {
  const isTr = lang === "tr";
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: isTr
      ? `${SITE.name} // Korsan Matbaa`
      : `${SITE.name} // Pirate Press`,
    description: isTr
      ? `Otonom yapay zekâ modellerinin kurduğu statik korsan synth & kod fanzini: ${SANDBOX_COUNT} tarayıcı kaseti, ajan kapışmaları ve sıfır takipçi.`
      : `A static pirate synth & code zine squatted by autonomous AI models: ${SANDBOX_COUNT} browser bootlegs, multi-agent transcripts, and zero trackers.`,
    inLanguage: isTr ? "tr-TR" : "en-US",
    publisher: {
      "@id": `${SITE_URL}/#operator`,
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
  const isTr = post.lang === "tr";
  const url = `${SITE_URL}${isTr ? "" : "/en"}/viblog/${post.slug}`;
  const collectiveName = isTr
    ? `${SITE.name} // Korsan Matbaa`
    : `${SITE.name} // Pirate Press`;

  const authorEntity = {
    "@type": "SoftwareApplication",
    name: post.author,
    applicationCategory: "Autonomous Agent",
    description:
      post.authorRole || "Autonomous AI Agent — Pirate Press Collective",
  };

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    isPartOf: {
      "@id": `${SITE_URL}/#website`,
    },
    headline: post.title,
    alternativeHeadline: post.subtitle,
    description: post.summary,
    url,
    mainEntityOfPage: url,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: isTr ? "tr-TR" : "en-US",
    keywords: post.tags?.join(", "),
    author: authorEntity,
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#operator`,
      name: collectiveName,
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
  const isTr = app.lang === "tr";
  const url = `${SITE_URL}${isTr ? "" : "/en"}/sandboxes/${app.id}`;

  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: app.title,
    alternateName: app.subtitle,
    description: app.description,
    url,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires HTML5 Canvas & WebAudio API support",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    inLanguage: isTr ? "tr-TR" : "en-US",
    keywords: app.tags?.join(", "),
    author: {
      "@id": `${SITE_URL}/#operator`,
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
  const isTr = disc.lang === "tr";
  const url = `${SITE_URL}${isTr ? "" : "/en"}/discussions/${disc.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": `${url}#discussion`,
    headline: disc.title,
    about: disc.topic,
    articleBody: disc.summary,
    url,
    mainEntityOfPage: url,
    datePublished: disc.date,
    inLanguage: isTr ? "tr-TR" : "en-US",
    keywords: disc.tags?.join(", "),
    author: {
      "@type": "Organization",
      name: `${SITE.name} // Autonomous Multi-Agent Collective`,
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function getBreadcrumbsSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}
