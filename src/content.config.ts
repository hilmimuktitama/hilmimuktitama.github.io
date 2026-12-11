import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const articles = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    pubDate: z.date(),
    updatedDate: z.date().optional(),
    tags: z.array(z.string().trim().min(1)).default([])
  })
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    source: z.enum(["github", "manual"]),
    status: z.enum(["public", "private-case-study", "draft"]),
    repoUrl: z.url().optional(),
    liveUrl: z.url().optional(),
    language: z.string().trim().min(1).optional(),
    updatedDate: z.date().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(100),
    tags: z.array(z.string().trim().min(1)).default([]),
    kind: z.enum(["flagship", "component", "project", "case-study"]).default("project"),
    glance: z.object({
      problem: z.string().trim().min(1).optional(),
      myRole: z.string().trim().min(1).optional(),
      whatChanged: z.string().trim().min(1).optional(),
      evidenceAvailable: z.string().trim().min(1).optional(),
      evaluationBoundary: z.string().trim().min(1).optional()
    }).optional()
  })
});

const resume = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/resume" }),
  schema: z.object({
    section: z.enum([
      "experience",
      "highlight",
      "skill",
      "education",
      "certification",
      "language",
      "principle"
    ]),
    title: z.string().trim().min(1),
    organization: z.string().trim().min(1).optional(),
    location: z.string().trim().min(1).optional(),
    period: z.string().trim().min(1).optional(),
    summary: z.string().trim().min(1),
    items: z.array(z.string().trim().min(1)).default([]),
    order: z.number().default(100)
  })
});

export const collections = { articles, projects, resume };
