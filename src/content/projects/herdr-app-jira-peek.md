---
title: "Jira Peek for Herdr"
description: "Jira beside your agents. A native JavaScript/GPUI panel and Rust runtime for Herdr that watches your focused terminal for allowlisted Jira issue keys and shows read-only issue context beside it."
source: "github"
status: "public"
repoUrl: "https://github.com/hilmimuktitama/herdr-app-jira-peek"
language: "JavaScript"
updatedDate: 2026-12-07
featured: true
order: 1
tags:
  - Herdr
  - Jira
  - Terminal
  - GPUI
  - Rust
kind: "flagship"
glance:
  problem: "Checking Jira ticket details while working inside terminal-based coding agents forces constant browser tab switching."
  myRole: "Built the native JavaScript/GPUI panel and Rust bridge runtime for Herdr with strict read-only boundaries."
  whatChanged: "Focused terminal panes surface matching Jira Cloud issues right beside your agents, using only validated allowlisted issue keys."
---

## Overview

**Jira beside your agents.** Jira Peek is an experimental native panel for [Herdr](https://github.com/herdrdev/herdr-app), the desktop terminal workspace. It watches your focused terminal pane for Jira issue keys and surfaces the matching Jira Cloud issue right beside it—no browser tab switching required.

## Architecture & Boundaries

- **Native desktop stack:** JavaScript/GPUI panel backed by a Rust bridge runtime, with no browser frontend.
- **Read-only by design:** Sends only read requests to Jira Cloud and never sends terminal input or submits agent prompts.
- **Allowlisted keys only:** Only validated, allowlisted project issue keys reach Jira.
- **Separate TUI edition:** A standalone terminal edition ([herdr-jira-peek](https://github.com/hilmimuktitama/herdr-jira-peek)) is maintained separately with independent releases.

## Workflow

- **Follow mode:** Automatically tracks the focused terminal pane and selects the latest confirmed Jira key (`F` resumes a paused source).
- **Quick setup:** Connects via Jira Cloud site URL, email, project keys, and a read-only scoped or classic API token.
- **Persistent state:** Closing and reopening the **Jira Peek** toolbar panel preserves selection, filter, paused state, and width.

## Links

- [GitHub Repository](https://github.com/hilmimuktitama/herdr-app-jira-peek)
- [MIT License](https://github.com/hilmimuktitama/herdr-app-jira-peek/blob/main/LICENSE)
