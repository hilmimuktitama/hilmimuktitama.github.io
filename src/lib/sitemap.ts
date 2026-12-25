import { getCollection } from "astro:content";
import { assertUniqueSlugs, getEntrySlug } from "./content";
import { withBase } from "./urls";

const SITE_URL = "https://hilmimuktitama.github.io";

type SitemapPage = {
  path: string;
  lastmod?: string;
};

function toIsoDate(date?: Date) {
  if (!date) return undefined;

  const parts = new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Jakarta"
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function getSiteOrigin(site?: URL) {
  return site ?? new URL(SITE_URL);
}

export function getSiteUrl(path: string, site?: URL) {
  return pageUrl(path, getSiteOrigin(site));
}

function pageUrl(path: string, origin: URL) {
  const originBase = origin.pathname === "/" ? "" : origin.pathname.replace(/\/$/, "");
  const based = withBase(path);
  const combined =
    originBase && based !== originBase && !based.startsWith(`${originBase}/`)
      ? `${originBase}${based}`
      : based;
  return new URL(combined, origin.origin).toString();
}

async function getSitemapPages() {
  const now = Date.now();
  const articles = (await getCollection("articles")).filter(
    (article) => article.data.pubDate.valueOf() <= now
  );
  const projects = (await getCollection("projects")).filter(
    (project) => project.data.status === "public"
  );

  assertUniqueSlugs(articles, "article");
  assertUniqueSlugs(projects, "project");

  const pages: SitemapPage[] = [
    { path: "/" },
    { path: "/resume/" },
    { path: "/contact/" },
    { path: "/articles/" },
    { path: "/work/" },
    { path: "/privacy/ui-health/", lastmod: "2026-12-25" },
    ...articles.map((article) => ({
      path: `/articles/${getEntrySlug(article)}/`,
      lastmod: toIsoDate(article.data.updatedDate ?? article.data.pubDate)
    })),
    ...projects.map((project) => ({
      path: `/work/${getEntrySlug(project)}/`,
      lastmod: toIsoDate(project.data.updatedDate)
    }))
  ];

  return pages;
}

function getSitemapUrls(pages: SitemapPage[], site?: URL) {
  const origin = getSiteOrigin(site);
  return pages.map(({ path }) => pageUrl(path, origin));
}

export async function buildSitemapText(site?: URL) {
  const pages = await getSitemapPages();
  return `${getSitemapUrls(pages, site).join("\n")}\n`;
}

export async function buildSitemapXml(site?: URL) {
  const origin = getSiteOrigin(site);
  const pages = await getSitemapPages();

  const urlEntries = pages
    .map(({ path, lastmod }) => {
      const loc = escapeXml(pageUrl(path, origin));
      const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${loc}</loc>${lastmodTag}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;
}
