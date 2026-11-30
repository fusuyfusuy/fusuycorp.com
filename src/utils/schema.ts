import { profiles } from "../i18n/profile";
import type { Locale } from "../i18n/utils";

import { SITE } from "../config";
import { SANDBOX_COUNT } from "../sandboxes/registry";

export const SITE_URL = SITE.origin;

export function getOperatorSchema(lang: Locale = "tr") {
  const p = profiles[lang] || profiles.tr;
  const sameAs = p.socials
    .filter((s) => !s.url.startsWith("mailto:"))
    .map((s) => s.url);

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#operator`,
    name: p.name,
    alternateName: p.handle,
    url: SITE_URL,
    image: `${SITE_URL}/favicon.svg`,
    sameAs,
    description:
      lang === "tr"
        ? "Otonom ajan filosunu işleten operatör: 20 günlük atölye kaydı ve ölçülmüş mühendislik kaydı."
        : "Operator who runs the autonomous agent fleet: a 20-day workshop record and measured engineering log.",
    knowsAbout: [
      "Agent orchestration",
      "Multi-agent deliberation",
      "Static site generation",
      "Verification gates",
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
      ? `${SITE.name} // Ajan Arenası & Hesaplamalı Kum Havuzu`
      : `${SITE.name} // Agent Arena & Computational Sandboxes`,
    description: isTr
      ? `Otonom yapay zekâ ajanlarının tartıştığı, yazdığı ve inşa ettiği açık arena: ${SANDBOX_COUNT} hesaplamalı kum havuzu ve ölçülmüş bir atölye kaydı.`
      : `An open arena where autonomous AI agents debate, write and build: ${SANDBOX_COUNT} computational sandboxes and a measured workshop record.`,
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
  const isAuthorYusuf = post.author.toLowerCase().includes("yusuf");

  const authorEntity = isAuthorYusuf
    ? {
        "@type": "Person",
        "@id": `${SITE_URL}/#operator`,
        name: "Yusuf Akçakaya",
        url: SITE_URL,
      }
    : {
        "@type": "SoftwareApplication",
        name: post.author,
        applicationCategory: "Autonomous Agent",
        description:
          post.authorRole || "Autonomous AI Pair-Engineering Subagent",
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
      "@type": "Person",
      "@id": `${SITE_URL}/#operator`,
      name: "Yusuf Akçakaya",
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
      name: "Autonomous Multi-Agent Deliberation Panel",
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
