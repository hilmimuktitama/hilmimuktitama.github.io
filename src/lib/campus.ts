import type { CollectionEntry } from "astro:content";
import { getEntrySlug } from "./content";
import { getReadingTime } from "./reading";
import { GITHUB_URL, LINKEDIN_URL, withBase } from "./urls";
import { CONTACT_EMAIL } from "./resume";

export type FloorBlock =
  | { type: "h"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "li"; text: string };

export interface CampusEssay {
  id: number;
  slug: string;
  url: string;
  date: string;
  tag: string;
  readTime: string;
  topics: string[];
  title: string;
  excerpt: string;
  sections: FloorBlock[];
}

export interface CampusExperiment {
  id: string;
  slug: string;
  url: string;
  num: string;
  name: string;
  title: string;
  date: string;
  tag: string;
  readTime: string;
  isProject: true;
  summary: string;
  repoUrl?: string;
  liveUrl?: string;
}

export interface CampusPayload {
  essays: CampusEssay[];
  experiments: CampusExperiment[];
  links: {
    email: string;
    linkedin: string;
    github: string;
    resume: string;
    contact: string;
  };
}

const AI_TOPIC_TAGS = ["ai", "building", "tools", "agents"];
const TEAMS_TOPIC_TAGS = ["tpm", "product", "judgment", "prioritization", "documentation"];

function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Convert full Markdown article body into structured editorial blocks for the 3D floor reader. */
export function markdownToFloorBlocks(markdown: string): FloorBlock[] {
  const blocks: FloorBlock[] = [];
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let inCodeFence = false;
  let inHtmlBlock = false;
  let paraBuf: string[] = [];
  let quoteBuf: string[] = [];

  const flushPara = () => {
    if (paraBuf.length === 0) return;
    const text = stripInlineMarkdown(paraBuf.join(" "));
    if (text) blocks.push({ type: "p", text });
    paraBuf = [];
  };

  const flushQuote = () => {
    if (quoteBuf.length === 0) return;
    const text = stripInlineMarkdown(quoteBuf.join(" "));
    if (text) blocks.push({ type: "quote", text: text.startsWith("“") || text.startsWith('"') ? text : `“${text}”` });
    quoteBuf = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (/^(```|~~~)/.test(trimmed)) {
      flushPara();
      flushQuote();
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    // Skip raw HTML figure/svg blocks used for custom diagrams
    if (/^<(figure|div|svg|table|style|script)\b/i.test(trimmed)) {
      flushPara();
      flushQuote();
      if (!/<\/(figure|div|svg|table|style|script)>/i.test(trimmed)) {
        inHtmlBlock = true;
      }
      continue;
    }
    if (inHtmlBlock) {
      if (/<\/(figure|div|svg|table|style|script)>/i.test(trimmed)) {
        inHtmlBlock = false;
      }
      continue;
    }

    // Skip footnote definitions and horizontal rules
    if (/^\[\^[^\]]+\]:/.test(trimmed) || /^[-*_]{3,}$/.test(trimmed) || /^\|.*\|$/.test(trimmed)) {
      flushPara();
      flushQuote();
      continue;
    }

    if (trimmed === "") {
      flushPara();
      flushQuote();
      continue;
    }

    // Headings
    const h2Match = trimmed.match(/^##\s+(.+)$/);
    if (h2Match) {
      flushPara();
      flushQuote();
      const text = stripInlineMarkdown(h2Match[1]).toUpperCase();
      if (text) blocks.push({ type: "h", text });
      continue;
    }

    const h3Match = trimmed.match(/^###+\s+(.+)$/);
    if (h3Match) {
      flushPara();
      flushQuote();
      const text = stripInlineMarkdown(h3Match[1]).toUpperCase();
      if (text) blocks.push({ type: "h3", text });
      continue;
    }

    // Blockquotes
    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      flushPara();
      if (quoteMatch[1].trim()) quoteBuf.push(quoteMatch[1].trim());
      continue;
    }

    // List items
    const listMatch = trimmed.match(/^(?:[-*+]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      flushPara();
      flushQuote();
      const text = stripInlineMarkdown(listMatch[1]);
      if (text) blocks.push({ type: "li", text });
      continue;
    }

    flushQuote();
    paraBuf.push(trimmed);
  }

  flushPara();
  flushQuote();

  return blocks;
}

const formatDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta"
  })
    .format(d)
    .toUpperCase();

export function buildCampusPayload(
  articles: CollectionEntry<"articles">[],
  projects: CollectionEntry<"projects">[]
): CampusPayload {
  const essays: CampusEssay[] = articles.map((article, idx) => {
    const slug = getEntrySlug(article);
    const lowerTags = article.data.tags.map((t) => t.toLowerCase());
    const topics: string[] = [];
    if (lowerTags.some((t) => AI_TOPIC_TAGS.includes(t))) topics.push("ai");
    if (lowerTags.some((t) => TEAMS_TOPIC_TAGS.includes(t))) topics.push("teams");

    const reading = getReadingTime(article.body ?? "");
    const sections = markdownToFloorBlocks(article.body ?? "");
    if (sections.length === 0) {
      sections.push({ type: "p", text: article.data.description });
    }

    return {
      id: idx + 1,
      slug,
      url: withBase(`/articles/${slug}/`),
      date: formatDate(article.data.pubDate),
      tag: (article.data.tags[0] ?? "NOTES").toUpperCase(),
      readTime: reading.label.toUpperCase(),
      topics,
      title: article.data.title,
      excerpt: article.data.description,
      sections
    };
  });

  const experiments: CampusExperiment[] = projects.map((project, idx) => {
    const slug = getEntrySlug(project);
    const reading = getReadingTime(project.body ?? "");
    const dateLabel = project.data.updatedDate
      ? formatDate(project.data.updatedDate)
      : "EXPERIMENT";
    return {
      id: slug,
      slug,
      url: withBase(`/work/${slug}/`),
      num: String(idx + 1).padStart(2, "0"),
      name: project.data.title.toUpperCase(),
      title: project.data.title,
      date: dateLabel,
      tag: (project.data.language ?? project.data.tags[0] ?? "PROJECT").toUpperCase(),
      readTime: reading.label.toUpperCase(),
      isProject: true,
      summary: project.data.description,
      repoUrl: project.data.repoUrl,
      liveUrl: project.data.liveUrl
    };
  });

  return {
    essays,
    experiments,
    links: {
      email: `mailto:${CONTACT_EMAIL}`,
      linkedin: LINKEDIN_URL,
      github: GITHUB_URL,
      resume: withBase("/resume/"),
      contact: withBase("/contact/")
    }
  };
}
