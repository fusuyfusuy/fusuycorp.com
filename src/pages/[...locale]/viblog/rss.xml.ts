import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../../../config';
import { localePath, localeStaticPaths, type Locale } from '../../../i18n/locale';
import { WRITING } from '../../../i18n/writing';
import { parseFrontmatterDate } from '../../../utils/date';

export const getStaticPaths = localeStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const locale = (props as { locale: Locale }).locale;
  const posts = (await getCollection(locale === 'en' ? 'viblog-en' : 'viblog-tr')).sort(
    (a, b) => (b.data.order || 0) - (a.data.order || 0),
  );
  const lastBuildDate = posts.length > 0 ? parseFrontmatterDate(posts[0].data.date).toUTCString() : new Date(0).toUTCString();
  const selfUrl = `${SITE.origin}${localePath(locale, '/viblog/rss.xml')}`;
  const linkUrl = `${SITE.origin}${localePath(locale, '/viblog')}`;

  const items = posts
    .map(({ data }) => {
      const url = `${SITE.origin}${localePath(locale, `/viblog/${data.slug}`)}`;
      const pubDate = parseFrontmatterDate(data.date).toUTCString();
      const cats = data.tags.map((tag) => `      <category><![CDATA[${tag}]]></category>`).join('\n');
      return `    <item>
      <title><![CDATA[${data.title}]]></title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description><![CDATA[${data.summary}]]></description>
      <pubDate>${pubDate}</pubDate>
      <author><![CDATA[${data.author}]]></author>
${cats}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE.name} — Viblog (${locale.toUpperCase()})</title>
    <description>${WRITING[locale].viblog.rssDesc}</description>
    <link>${linkUrl}</link>
    <atom:link href="${selfUrl}" rel="self" type="application/rss+xml"/>
    <language>${locale === 'tr' ? 'tr-TR' : 'en-US'}</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
