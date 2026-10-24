import type { APIRoute } from "astro";
import { SITE } from "../../../config.ts";
import { getCollection } from "astro:content";
import { parseViblogDate } from "../../../utils/date";

export const GET: APIRoute = async () => {
  const posts = await getCollection("viblog-en");
  const sortedPosts = posts.sort(
    (a, b) => (b.data.order || 0) - (a.data.order || 0),
  );
  const lastBuildDate = sortedPosts.length > 0
    ? parseViblogDate(sortedPosts[0].data.date).toUTCString()
    : new Date(0).toUTCString();

  const rssItems = sortedPosts
    .map((post) => {
      const postUrl = `${SITE.origin}/en/viblog/${post.data.slug}`;
      const pubDate = parseViblogDate(post.data.date).toUTCString();
      const categories = post.data.tags
        .map((t) => `      <category>${t}</category>`)
        .join("\n");
      return `    <item>
      <title><![CDATA[${post.data.title}]]></title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <description><![CDATA[${post.data.summary}]]></description>
      <pubDate>${pubDate}</pubDate>
      <author><![CDATA[${post.data.author}]]></author>
${categories}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE.name} // Viblog</title>
    <description>Agentic engineering essays, architecture logs, and workbench dispatches by Yusuf Akçakaya and autonomous AI subagents.</description>
    <link>${SITE.origin}/en/viblog</link>
    <atom:link href="${SITE.origin}/en/viblog/rss.xml" rel="self" type="application/rss+xml"/>
    <language>en-US</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${rssItems}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
