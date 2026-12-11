import type { CollectionEntry } from "astro:content";
import { assertUniqueSlugs, getEntrySlug } from "./content";
import { getReadingTime } from "./reading";
import { GITHUB_URL, LINKEDIN_URL, withBase } from "./urls";
import { CONTACT_EMAIL } from "./resume";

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
  headingCount: number;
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

/** Count the h2 headings the native reader turns into chapter ticks. */
function countChapterHeadings(markdown: string): number {
  const lines = String(markdown ?? "").replace(/\r\n/g, "\n").split("\n");
  let fence: { char: string; length: number } | null = null;
  let count = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (match && match[1][0] === fence.char && match[1].length >= fence.length) {
        fence = null;
      }
      continue;
    }
    if (match) {
      fence = { char: match[1][0], length: match[1].length };
      continue;
    }
    if (/^ {0,3}##(?!#)\s+\S/.test(line)) {
      count += 1;
      continue;
    }
    if (
      line.trim() &&
      /^ {0,3}-{3,}\s*$/.test(lines[index + 1] ?? "")
    ) {
      count += 1;
    }
  }

  return count;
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
  assertUniqueSlugs(articles, "article");
  assertUniqueSlugs(projects, "project");

  const essays: CampusEssay[] = articles.map((article, idx) => {
    const slug = getEntrySlug(article);
    const lowerTags = article.data.tags.map((t) => t.toLowerCase());
    const topics: string[] = [];
    if (lowerTags.some((t) => AI_TOPIC_TAGS.includes(t))) topics.push("ai");
    if (lowerTags.some((t) => TEAMS_TOPIC_TAGS.includes(t))) topics.push("teams");

    const reading = getReadingTime(article.body ?? "");

    return {
      id: idx + 1,
      slug,
      url: withBase(`/articles/${slug}/`),
      date: formatDate(article.data.pubDate),
      tag: (article.data.tags[0] || "NOTES").toUpperCase(),
      readTime: reading.label.toUpperCase(),
      topics,
      title: article.data.title,
      excerpt: article.data.description,
      headingCount: countChapterHeadings(article.body ?? "")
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
      tag: (project.data.language || project.data.tags[0] || "PROJECT").toUpperCase(),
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
