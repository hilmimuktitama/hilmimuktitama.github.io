import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getEntrySlug } from "../lib/content";
import { withBase } from "../lib/urls";

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL("https://hilmimuktitama.github.io");
  const articles = (await getCollection("articles"))
    .filter((entry) => entry.data.pubDate.valueOf() <= Date.now())
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  const feedUrl = new URL(withBase("/rss.xml"), origin).toString();
  const homeUrl = new URL(withBase("/"), origin).toString();

  const items = articles
    .map((article) => {
      const slug = getEntrySlug(article);
      const url = new URL(withBase(`/articles/${slug}/`), origin).toString();
      const categories = article.data.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");
      return [
        "    <item>",
        `      <title>${escapeXml(article.data.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${article.data.pubDate.toUTCString()}</pubDate>`,
        `      <description>${escapeXml(article.data.description)}</description>`,
        categories,
        "    </item>"
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Hilmi Muktitama</title>
    <link>${escapeXml(homeUrl)}</link>
    <description>Writing, experiments, and notes on technology and work by Hilmi Muktitama.</description>
    <language>en</language>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8"
    }
  });
};
