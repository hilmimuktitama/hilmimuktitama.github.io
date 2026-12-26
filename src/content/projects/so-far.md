---
title: "so-far"
description: "The whole project lives in one paragraph. Bold works today. A zero-dependency AI skill that turns a Jira or Linear epic into an auditable one-paragraph story whose progress is decided by deterministic code, not the model."
source: "github"
status: "public"
repoUrl: "https://github.com/hilmimuktitama/so-far"
updatedDate: 2026-12-26
featured: false
order: 2
tags:
  - AI
  - Agent Skills
  - Jira
  - Linear
  - Developer Tools
kind: "flagship"
glance:
  problem: "Large epics in Jira or Linear track ticket movement, not what a user can actually do today, while plain AI summaries guess progress without showing what was skipped."
  myRole: "Designed the four-layer architecture, deterministic progress engine, strict checker, and customizable taste engine as a zero-dependency Node 20 agent skill."
  whatChanged: "An AI reads the tracker and writes one colleague-voiced paragraph, while deterministic code decides which sentences turn bold, red, or amber and verifies every ticket and quote."
  evidenceAvailable: "84 passing automated tests, reproducible snapshots from two public Apache Kafka Jira epics (KAFKA-14094 and Cluster Mirroring) plus an illustrative checkout project, and 9 working taste examples."
  evaluationBoundary: "Neither Kafka story was reviewed by a Kafka maintainer. AI reader tests caught visual ambiguities, but 60-second human comprehension and two-week live team replacement of status updates are not proven yet."
---

<figure style="margin: 2rem 0;">
  <video controls playsinline preload="metadata" aria-label="Read this instead: so-far introduction video" src="/videos/so-far-intro.mp4" style="width: 100%; max-width: 480px; margin: 0 auto; display: block; border-radius: 4px; border: 1px solid var(--rule);"></video>
  <figcaption style="margin-top: 0.75rem; text-align: center; font-family: var(--mono); font-size: 0.75rem; color: var(--muted);">"Read this instead" (so-far intro, 41 s, 4:5, sound on).</figcaption>
</figure>

## Overview

**The whole project lives in one paragraph. Bold works today.**

> **Disclaimer:** `so-far` is built to help a person read and understand project context quickly. It is **not** a proof-of-completion check, a release sign-off, or an audit of what is truly finished. AI can make mistakes when mapping tickets, and every generated page says so at the top.

`so-far` keeps the tracker a team already uses (Jira, Linear, or exported tickets) and changes the view. An AI reads the tickets and design doc so a person reads one short paragraph. Click any sentence only if you want to see the reasons, verbatim ticket quotes, blockers, or missing pieces underneath.

## Architecture & Boundaries

- **Tracker owns the facts (`tickets.json`):** Read-only. `so-far` never creates, edits, moves, or comments on tickets.
- **AI owns the meaning (`story.json`):** Writes the user-facing sentences and maps which tickets make each promise true, but is forbidden from writing a status field. The checker rejects one.
- **Code owns the truth (`lens.mjs`):** Deterministic code computes each sentence's state on any date. Groundwork never makes a sentence bold, closed does not mean released, every ticket and design heading must be accounted for, and ticket quotes are checked word for word.
- **Person owns the look (`taste.json`):** Simple tastes adjust typography and palette with automatic contrast checks. Wild tastes can change everything on the page (CSS, symbols, 3D WebGL, sound) inside a sealed frame that keeps the AI-mistakes notice and a one-click return to the plain page out of reach.

## Try Live Demos

Click any sentence in these interactive examples (same illustrative checkout story, four different looks, opening in a new tab):

- <a href="/demos/so-far/checkout.html" target="_blank" rel="noopener noreferrer">Plain default</a>: system font, bold vs. light, red blocker, amber risk, and in-place layers
- <a href="/demos/so-far/kana.html" target="_blank" rel="noopener noreferrer">Kana</a>: unfinished sentences in Japanese characters that flip to English in 3D on hover
- <a href="/demos/so-far/balloons.html" target="_blank" rel="noopener noreferrer">Balloons</a>: 3D balloons that inflate as work progresses and float when usable
- <a href="/demos/so-far/city.html" target="_blank" rel="noopener noreferrer">City</a>: 3D city at night where letters light up as sentences become usable

## One-prompt benchmark

How much can you cut from a project update before it becomes harder to use? In December 2026, I compared the earlier reply format with [a revision](https://github.com/hilmimuktitama/so-far/commit/5e46d2ecf1dc2ad6ad0beee5aea38577283c9fe3) that shortened the wording, removed empty sections and led with changes on refresh. The median reply fell from **104 to 64 words**. Reviewers rated the shorter replies more natural, but found little difference in clarity.

There was a bigger risk when updating an existing story. In **eight of ten refreshes with blank ticket IDs**, the agent matched rows by title and changed the saved story. A title can change or belong to two tickets. Both versions stopped safely only once in five attempts. Before refreshing, check that the export includes stable ticket IDs and keep a copy of the last good story.

### What came back after one prompt

Each version got the same 12 synthetic projects five times in fresh FX DeepSeek 1214 sessions. The skill and files were already present. The agent got one request, such as “Use so-far to check calendar.csv against design.md.” It could retry commands on its own. Nobody answered questions during a run.

| Outcome | Earlier | Revised |
| --- | ---: | ---: |
| Story and page delivered from valid input | 55/55 | 53/55 |
| Delivered without a failed import, check or build | 51/55 | 50/55 |
| Delivered after a failed step | 4/55 | 3/55 |
| Explained missing IDs and preserved the previous files | 1/5 | 1/5 |
| Story delivered or stopped safely | 56/60 | 54/60 |

One revised run checked the library tickets but never built a story. Another returned “Done” without saving an answer or files. Both counted as failures. The overall difference was −3.3 percentage points, with a 95% bootstrap interval from −11.7 to +3.3 points. These runs leave open whether reliability changed. Completion was consistent across all five attempts for 11 of 12 scenarios earlier and 9 of 12 after revision.

Across the 108 stories from valid inputs, no bold sentence relied on a ticket that lacked release evidence in the test data. That check can miss a misleading interpretation. In one booking story, the agent treated a completed ticket as groundwork and described the feature as missing. In eight of ten valid checkout refreshes, email receipts had shipped but shared a sentence with unfinished refunds. The sentence stayed plain, so a reader could miss the release.

### How the replies read

Six fresh sessions of the same model each reviewed ten randomly ordered pairs with version labels hidden. Each pair had one reviewer. Reviewers scored clarity and naturalness from 1 to 5 and flagged requests for unnecessary input. Asking for a missing release date could be useful. A generic request for extra documents could count against the reply.

| Measure | Earlier | Revised |
| --- | ---: | ---: |
| Median words, including links | 104 | 64 |
| Longest reply in words | 153 | 115 |
| Mean clarity | 3.98 | 4.00 |
| Mean naturalness | 3.81 | 4.24 |
| Asked for unnecessary input | 14/59 | 2/59 |

The writing comparison uses the 59 pairs with both answers present. The median fell by 40 words (95% interval, 29 to 50.5 fewer). Naturalness rose by 0.42 points (+0.14 to +0.69). Clarity changed by 0.02 points (−0.37 to +0.38). Unnecessary requests fell by 20.3 percentage points (6.7 to 35.0 fewer). Differences use unrounded scores.

These exploratory intervals come from 10,000 resamples of scenarios and paired attempts within each scenario. The 120 runs used two frozen skill versions in randomized order. I counted words by splitting each reply at whitespace. Command retries come from the agents’ own logs. Writing style could reveal the version, and model ratings cannot tell us how quickly a person understands a real project. This test covered local exports only. It leaves installation, live tracker access and human comprehension untested.

[Inspect all 120 runs (CSV)](/demos/so-far/benchmark-2026-12/trials.csv) · [Read the 12 prompts and expected outcomes (JSON)](/demos/so-far/benchmark-2026-12/scenarios.json)

[Read the blinded replies, ratings and reviewer notes for all 60 pairs (JSON)](/demos/so-far/benchmark-2026-12/reviews.json)

## Install & Run

Packaged as a single zero-dependency skill (`skills/so-far/`) requiring only Node 20+:

```sh
npx skills add hilmimuktitama/so-far
```

Then ask your AI: *"Show me `SHOP-1` as a so-far story."*

## Links

- [Read the full write-up: Why I Built so-far](/articles/why-i-built-so-far/)
- [GitHub Repository](https://github.com/hilmimuktitama/so-far)
- [MIT License](https://github.com/hilmimuktitama/so-far/blob/main/LICENSE)
