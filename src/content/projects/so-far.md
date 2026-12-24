---
title: "so-far"
description: "The whole project lives in one paragraph. Bold works today. A zero-dependency AI skill that turns a Jira or Linear epic into an auditable one-paragraph story whose progress is decided by deterministic code, not the model."
source: "github"
status: "public"
repoUrl: "https://github.com/hilmimuktitama/so-far"
language: "JavaScript"
updatedDate: 2026-12-24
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
  myRole: "Designed the four-layer architecture, deterministic progress engine, strict checker, and customizable taste engine as a zero-dependency Node 22 agent skill."
  whatChanged: "An AI reads the tracker and writes one colleague-voiced paragraph, while deterministic JavaScript decides which sentences turn bold, red, or amber and verifies every ticket and quote."
  evidenceAvailable: "51 passing automated tests, reproducible snapshots from two public Apache Kafka Jira epics (KAFKA-14094 and Cluster Mirroring) plus an illustrative checkout project, and 9 working taste examples."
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
- **Code owns the truth (`lens.mjs`):** Pure JavaScript computes each sentence's state on any date. Groundwork never makes a sentence bold, closed does not mean released, every ticket and design heading must be accounted for, and ticket quotes are checked word for word.
- **Person owns the look (`taste.json`):** Simple tastes adjust typography and palette with automatic contrast checks. Wild tastes can change everything on the page (CSS, symbols, 3D WebGL, sound) inside a sealed frame that keeps the AI-mistakes notice and a one-click return to the plain page out of reach.

## Try Live Demos

Click any sentence in these interactive examples (same illustrative checkout story, four different looks, opening in a new tab):

- <a href="/demos/so-far/checkout.html" target="_blank" rel="noopener noreferrer">Plain default</a>: system font, bold vs. light, red blocker, amber risk, and in-place layers
- <a href="/demos/so-far/kana.html" target="_blank" rel="noopener noreferrer">Kana</a>: unfinished sentences in Japanese characters that flip to English in 3D on hover
- <a href="/demos/so-far/balloons.html" target="_blank" rel="noopener noreferrer">Balloons</a>: 3D balloons that inflate as work progresses and float when usable
- <a href="/demos/so-far/city.html" target="_blank" rel="noopener noreferrer">City</a>: 3D city at night where letters light up as sentences become usable

## Install & Run

Packaged as a single zero-dependency skill (`skills/so-far/`) requiring only Node 22+:

```sh
npx skills add hilmimuktitama/so-far
```

Then ask your AI: *"Show me `SHOP-1` as a so-far story."*

## Links

- [Read the full write-up: Why I Built so-far](/articles/why-i-built-so-far/)
- [GitHub Repository](https://github.com/hilmimuktitama/so-far)
- [MIT License](https://github.com/hilmimuktitama/so-far/blob/main/LICENSE)
