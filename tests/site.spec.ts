import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 }
] as const;

const standaloneRoutes = [
  "/articles/",
  "/work/",
  "/work/herdr-app-jira-peek/",
  "/resume/",
  "/contact/",
  "/privacy/ui-health/"
] as const;

type CampusEssay = { slug: string; title: string; headingCount: number };

interface RuntimeErrors {
  pageErrors: string[];
  consoleErrors: string[];
}

interface PrepareOptions {
  width?: number;
  height?: number;
  surface?: "light" | "paper" | "dark";
}

function watchErrors(page: Page, allowedConsole: RegExp[] = []): RuntimeErrors {
  const errors: RuntimeErrors = { pageErrors: [], consoleErrors: [] };
  page.on("pageerror", (error) => errors.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (allowedConsole.some((pattern) => pattern.test(text))) return;
    errors.consoleErrors.push(text);
  });
  return errors;
}

function expectNoRuntimeErrors(errors: RuntimeErrors, context: string) {
  expect(errors.pageErrors, `${context}: page errors`).toEqual([]);
  expect(errors.consoleErrors, `${context}: console errors`).toEqual([]);
}

async function preparePage(page: Page, options: PrepareOptions = {}) {
  if (options.width && options.height) {
    await page.setViewportSize({ width: options.width, height: options.height });
  }
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript((surface: string | null) => {
    if (sessionStorage.getItem("e2e-storage-ready")) return;
    sessionStorage.setItem("e2e-storage-ready", "1");
    localStorage.clear();
    if (surface) {
      localStorage.setItem("campus-surface", surface);
      localStorage.setItem("theme", surface === "dark" ? "dark" : "light");
    }
  }, options.surface ?? null);
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 2);
}

async function readCampusEssays(page: Page): Promise<CampusEssay[]> {
  return page.evaluate(() => {
    const raw = document.getElementById("campus-data")?.textContent ?? "{}";
    const payload = JSON.parse(raw) as { essays?: CampusEssay[] };
    return payload.essays ?? [];
  });
}

async function readerFontSize(page: Page) {
  return page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--reader-font-size").trim()
  );
}

test.describe("campus home", () => {
  test("desktop stage, section navigation, and theme cycle stay clean", async ({ page }) => {
    await preparePage(page, { width: 1440, height: 900 });
    const errors = watchErrors(page);

    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.ok()).toBeTruthy();

    await expect(page.locator("#stage-canvas")).toBeVisible();
    await expect(page.locator("#crumb-home")).toHaveText("Hilmi Muktitama");
    await expect(page.locator("#ctrl-sound")).toHaveCount(0);
    await expect(page.locator("#ctrl-pause")).toHaveCount(0);
    expect(await page.locator("#floor-map-svg .floor-map-node").count()).toBeGreaterThanOrEqual(5);
    await expect(page.locator("#floor-map-svg #map-node-resume")).toHaveCount(1);

    const html = page.locator("html");
    const themeButton = page.locator("#ctrl-theme");
    const themeColor = page.locator('meta[name="theme-color"]');

    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(themeButton).toHaveText("Paper");
    await expect(themeButton).toHaveAttribute("aria-label", "Theme: Light. Change to Paper.");
    await expect(themeButton).not.toHaveAttribute("aria-pressed");
    await expect(themeColor).toHaveAttribute("content", "#ffffff");

    await themeButton.click();
    await expect(html).toHaveAttribute("data-theme", "paper");
    await expect(themeButton).toHaveText("Dark");
    await expect(themeButton).toHaveAttribute("aria-label", "Theme: Paper. Change to Dark.");
    await expect(themeColor).toHaveAttribute("content", "#f6f1e7");
    expect(await page.evaluate(() => localStorage.getItem("campus-surface"))).toBe("paper");

    await themeButton.click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(themeButton).toHaveText("Light");
    await expect(themeColor).toHaveAttribute("content", "#12275a");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");

    await themeButton.click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(themeButton).toHaveText("Paper");
    await expect(themeButton).toHaveAttribute("aria-label", "Theme: Light. Change to Paper.");
    await expect(themeColor).toHaveAttribute("content", "#ffffff");

    for (const [node, crumb] of [
      ["writing", "Writing"],
      ["experiments", "Experiments"],
      ["about", "About"]
    ] as const) {
      await page.locator(`[data-nav-node="${node}"]`).click();
      await expect(page).toHaveURL(new RegExp(`#${node}$`));
      await expect(page.locator(`[data-nav-node="${node}"]`)).toHaveAttribute("aria-current", "page");
      await expect(page.locator("#crumb-title")).toHaveText(`\u00b7 ${crumb}`);
    }

    await page.locator("#crumb-home").click();
    expect(new URL(page.url()).hash).toBe("");
    await expect(page.locator('[data-nav-node="home"]')).toHaveAttribute("aria-current", "page");

    await page.goto("/#experiments", { waitUntil: "networkidle" });
    await expect(page.locator('[data-nav-node="experiments"]')).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#crumb-title")).toHaveText("\u00b7 Experiments");

    await expectNoHorizontalOverflow(page);
    expectNoRuntimeErrors(errors, "campus home");
  });

  test("essay reader deep link, typography, chapters, escape, and standalone handoff stay clean", async ({ page }) => {
    await preparePage(page, { width: 1440, height: 900 });
    const errors = watchErrors(page);

    await page.goto("/", { waitUntil: "networkidle" });
    const essays = await readCampusEssays(page);
    expect(essays.length).toBeGreaterThan(0);

    const essay = essays.find((entry) => entry.headingCount >= 2) ?? essays[0];
    const headingCount = essay.headingCount;
    const reader = page.locator("#essay-reader-layer");

    await page.goto(`/#article/${essay.slug}`, { waitUntil: "networkidle" });
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.locator(".essay-title")).toHaveText(essay.title);
    await expect(reader.locator(".essay-body p").first()).toBeVisible();
    await expect(page.locator("#reader-size-group")).not.toHaveClass(/is-hidden/);
    await expect(page.locator("#chapter-rail")).toHaveClass(/is-visible/);
    await expect(page.locator("#chapter-rail .chapter-tick")).toHaveCount(headingCount);

    const bodyText = await reader.innerText();
    expect(bodyText).not.toMatch(/\bundefined\b|\bNaN\b|\[object Object\]/);
    expect(headingCount).toBeGreaterThanOrEqual(2);

    const initialFontSize = await readerFontSize(page);
    expect(initialFontSize).toMatch(/^(18|20)px$/);
    const initialStep = initialFontSize === "18px" ? 0 : 1;

    await page.locator("#ctrl-size-up").click();
    const enlargedFontSize = `${Number.parseInt(initialFontSize, 10) + 2}px`;
    expect(await readerFontSize(page)).toBe(enlargedFontSize);
    expect(await page.evaluate(() => localStorage.getItem("campus-font-step"))).toBe(String(initialStep + 1));

    await page.reload({ waitUntil: "networkidle" });
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.locator(".essay-title")).toHaveText(essay.title);
    expect(await readerFontSize(page)).toBe(enlargedFontSize);

    await page.locator("#chapter-rail .chapter-tick").nth(1).click();
    await expect.poll(() => reader.evaluate((layer) => layer.scrollTop)).toBeGreaterThan(0);

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/#writing$/);
    await expect(reader).not.toHaveClass(/is-active/);
    await expect(page.locator("#reader-size-group")).toHaveClass(/is-hidden/);
    await expect(page.locator('[data-nav-node="writing"]')).toHaveAttribute("aria-current", "page");

    await page.goto(`/#essay/${essay.slug}`, { waitUntil: "networkidle" });
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.getByRole("button", { name: /Open standalone article page/i })).toHaveCount(0);
    await page.goto(`/articles/${essay.slug}/`, { waitUntil: "networkidle" });
    await expect(page.locator("main h1")).toHaveText(essay.title);

    expectNoRuntimeErrors(errors, "essay reader");
  });

  test("resume is a first-class campus destination with a reader and map dot", async ({ page }) => {
    await preparePage(page, { width: 1440, height: 900 });
    const errors = watchErrors(page);

    await page.goto("/#about", { waitUntil: "networkidle" });
    await expect(page.locator('[data-nav-node="about"]')).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#map-node-resume")).toHaveCount(1);

    await page.locator("#map-node-resume").click();
    await expect(page).toHaveURL(/#resume$/);

    const reader = page.locator("#essay-reader-layer");
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.locator(".essay-title")).toHaveText("Hilmi Muktitama");
    await expect(reader).toContainText("Selected program highlights");
    await expect(reader).toContainText("Work history");
    await expect(reader).toContainText("Background");
    await expect(page.locator("#map-node-resume")).toHaveClass(/is-active/);
    await expect(page.locator("#chapter-rail .chapter-tick")).toHaveCount(3);
    await expect(page.locator("#reader-size-group")).toHaveClass(/is-hidden/);
    await expect(reader.getByRole("button", { name: /Print/ })).toHaveCount(0);
    const readerDownload = reader.getByRole("link", { name: /Download PDF/ });
    await expect(readerDownload).toHaveAttribute("href", "/Hilmi-Muktitama-Resume.pdf");
    expect(await readerDownload.getAttribute("download")).not.toBeNull();

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/#about$/);
    await expect(reader).not.toHaveClass(/is-active/);
    await expect(page.locator('[data-nav-node="about"]')).toHaveAttribute("aria-current", "page");

    await page.goto("/#resume", { waitUntil: "networkidle" });
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.getByRole("link", { name: /Full page/ })).toHaveAttribute("href", "/resume/");
    await expect(reader.getByRole("link", { name: /Email me/ })).toHaveAttribute("href", "mailto:hilmimukti@gmail.com");
    await expectNoHorizontalOverflow(page);

    expectNoRuntimeErrors(errors, "resume campus destination");
  });

  test("project reader Escape and browser Back keep the campus wing", async ({ page }) => {
    await preparePage(page, { width: 390, height: 844 });
    const errors = watchErrors(page);

    await page.goto("/#work/herdr-app-jira-peek", { waitUntil: "networkidle" });
    const reader = page.locator("#essay-reader-layer");
    await expect(reader).toHaveClass(/is-active/);

    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/#experiments$/);
    await expect(reader).not.toHaveClass(/is-active/);
    await expect(page.locator('[data-nav-node="experiments"]')).toHaveAttribute("aria-current", "page");

    await page.locator('[data-nav-node="writing"]').click();
    await expect(page).toHaveURL(/#writing$/);
    const card = page.locator(".mob-article-card").first();
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/#essay\//);
    await expect(reader).toHaveClass(/is-active/);

    await page.goBack();
    await expect(page).toHaveURL(/#writing$/);
    await expect(reader).not.toHaveClass(/is-active/);
    await expect(page.locator('[data-nav-node="writing"]')).toHaveAttribute("aria-current", "page");

    expectNoRuntimeErrors(errors, "campus history");
  });

  test("reader preserves tables and footnotes and resumes the bookmarked passage", async ({ page }) => {
    await preparePage(page, { width: 1440, height: 900 });
    const errors = watchErrors(page);
    const slug = "not-technical-is-also-weaponized-incompetence";
    await page.goto(`/#article/${slug}`);
    const reader = page.locator("#essay-reader-layer");
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.locator("table")).toHaveCount(5);
    await expect(reader.locator('[data-footnote-ref]')).toHaveCount(9);
    await expect(reader.locator(".essay-meta")).toContainText("26 MIN READ");
    await reader.evaluate((el) => el.scrollTop = (el.scrollHeight - el.clientHeight) / 2);
    await expect.poll(() => page.evaluate((key) => Number(localStorage.getItem(key)), `campus-bookmark:${slug}`)).toBeCloseTo(0.5, 1);
    await page.reload();
    await expect(reader).toHaveClass(/is-active/);
    await expect.poll(() => reader.evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight))).toBeCloseTo(0.5, 1);

    await reader.evaluate((el) => el.scrollTop = (el.scrollHeight - el.clientHeight) * 0.06);
    await expect.poll(() => page.evaluate((key) => Number(localStorage.getItem(key)), `campus-bookmark:${slug}`)).toBeCloseTo(0.06, 2);
    await page.reload();
    await expect(reader).toHaveClass(/is-active/);
    await expect.poll(() => reader.evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight))).toBeCloseTo(0.06, 1);
    expectNoRuntimeErrors(errors, "bookmarked essay");
  });

  test("mobile editorial layer switches sections, filters, opens the reader, and adapts to desktop width", async ({ page }) => {
    await preparePage(page, { width: 390, height: 844 });
    const errors = watchErrors(page);

    await page.goto("/", { waitUntil: "networkidle" });
    const layer = page.locator("#mobile-campus-layer");
    await expect(layer).toHaveClass(/is-active/);
    await expect(layer.locator(".mob-hero-title")).toHaveText(/GOOD WORK/i);
    await expect(layer.locator(".mob-index-row")).toHaveCount(3);
    await expect(page.locator('[data-nav-node="home"]')).toHaveAttribute("aria-current", "page");
    await expectNoHorizontalOverflow(page);

    await layer.getByRole("button", { name: /Writing/i }).click();
    await expect(layer.locator(".mob-section-title")).toHaveText("Writing");
    await expect(layer.locator(".mob-filter-btn")).toHaveCount(3);
    const allCardCount = await layer.locator(".mob-article-card").count();
    expect(allCardCount).toBeGreaterThan(0);

    await layer.getByRole("button", { name: /^AI \(/ }).click();
    await expect(layer.getByRole("button", { name: /^AI \(/ })).toHaveClass(/is-active/);
    const aiCardCount = await layer.locator(".mob-article-card").count();
    expect(aiCardCount).toBeGreaterThan(0);
    expect(aiCardCount).toBeLessThan(allCardCount);

    const firstCard = layer.locator(".mob-article-card").first();
    const firstTitle = (await firstCard.locator(".mob-article-title").textContent())?.trim() ?? "";
    await firstCard.click();

    const reader = page.locator("#essay-reader-layer");
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.locator(".essay-title")).toHaveText(firstTitle);
    await expect(layer).not.toHaveClass(/is-active/);
    await expect(page).toHaveURL(/#essay\//);
    await expect(page.locator("#chapter-rail")).toBeHidden();
    await expectNoHorizontalOverflow(page);

    await reader.getByRole("button", { name: /^← Writing$/ }).click();
    await expect(page).toHaveURL(/#writing$/);
    await expect(layer).toHaveClass(/is-active/);
    await expect(layer.locator(".mob-section-title")).toHaveText("Writing");
    await expect(layer.getByRole("button", { name: /^AI \(/ })).toHaveClass(/is-active/);

    await page.locator('[data-nav-node="experiments"]').click();
    await expect(layer.locator(".mob-section-title")).toHaveText("Experiments");
    await expect(layer).toContainText(/Jira Peek for Herdr/i);
    const projCard = layer.locator(".mob-article-card").first();
    await expect(projCard).toBeVisible();
    await projCard.click();
    await expect(page).toHaveURL(/#work\/herdr-app-jira-peek$/);
    await expect(reader).toHaveClass(/is-active/);
    await expect(reader.getByRole("link", { name: /GitHub Repository/i }).first()).toHaveAttribute(
      "href",
      "https://github.com/hilmimuktitama/herdr-app-jira-peek"
    );

    await page.locator('[data-nav-node="about"]').click();
    await expect(layer.locator(".mob-section-title")).toHaveText("About");
    await expect(layer.getByRole("link", { name: /Email me/i })).toHaveAttribute("href", "mailto:hilmimukti@gmail.com");
    await expect(layer.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/hilmimuktitama");
    await expect(layer.getByRole("button", { name: /Resume/ })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(layer).not.toHaveClass(/is-active/);
    await expect(page.locator("#stage-canvas")).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(layer).toHaveClass(/is-active/);
    await expect(layer.locator(".mob-section-title")).toHaveText("About");

    expectNoRuntimeErrors(errors, "mobile campus");
  });
});

test.describe("page transitions", () => {
  test("home brand and resume title share the resume transition name", async ({ page }) => {
    await preparePage(page, { width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("#crumb-home")).toHaveCSS("view-transition-name", "resume-title");

    await page.goto("/resume/", { waitUntil: "networkidle" });
    await expect(page.locator("main h1#resume-title")).toHaveCSS("view-transition-name", "resume-title");
  });
});

test.describe("standalone routes", () => {
  for (const viewport of viewports) {
    test(`archive routes stay clean at ${viewport.name} width`, async ({ page }) => {
      await preparePage(page, { width: viewport.width, height: viewport.height });
      const errors = watchErrors(page);

      for (const route of standaloneRoutes) {
        errors.pageErrors.length = 0;
        errors.consoleErrors.length = 0;

        const response = await page.goto(route, { waitUntil: "networkidle" });
        expect(response?.status(), `status for ${route}`).toBe(200);
        await expect(page).toHaveTitle(/\S/);
        await expect(page.locator("main")).toBeVisible();
        await expect(page.locator("main h1")).toHaveCount(1);
        await expect(page.locator("main h1")).toBeVisible();
        await expect(page.locator('nav[aria-label="Primary navigation"]')).toBeVisible();
        await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", "/rss.xml");
        await expectNoHorizontalOverflow(page);

        expectNoRuntimeErrors(errors, route);
      }
    });
  }

  test("resume page publishes highlights, capabilities, and the PDF download", async ({ page, request }) => {
    await preparePage(page, { width: 1440, height: 900 });
    const errors = watchErrors(page);

    const response = await page.goto("/resume/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);

    const main = page.locator("main");
    await expect(main.getByRole("heading", { name: "Selected program highlights", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Capabilities and tools", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Program leadership", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Technical delivery", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "AI, automation, and tools", exact: true })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Certifications", exact: true })).toHaveCount(0);
    await expect(main).toContainText("Bachelor of Computer Science (S.Kom.), Informatics Engineering");
    await expect(main).toContainText("GPA: 3.42/4.00");
    await expect(main).toContainText("Mekari (PT Mid Solusi Nusantara)");
    await expect(main).toContainText("Privy (PT Privy Identitas Digital)");

    const download = main.getByRole("link", { name: "Download PDF" });
    await expect(download).toHaveAttribute("href", "/Hilmi-Muktitama-Resume.pdf");
    expect(await download.getAttribute("download")).not.toBeNull();
    await expect(main.getByRole("button", { name: "Print / PDF" })).toBeVisible();

    const pdf = await request.get("/Hilmi-Muktitama-Resume.pdf");
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("pdf");

    await expectNoHorizontalOverflow(page);
    expectNoRuntimeErrors(errors, "resume page");
  });

  test("article detail, reading outline, next note, and 404 render cleanly", async ({ page, context }) => {
    await preparePage(page, { width: 1440, height: 900, surface: "dark" });
    const errors = watchErrors(page);

    const response = await page.goto("/articles/ai-is-non-deterministic/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#12275a");
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("main h1")).toContainText("AI Is Non-Deterministic");
    await expect(page.locator(".reading-outline-desktop")).toBeVisible();
    await expect(page.locator(".reading-outline-desktop li")).not.toHaveCount(0);
    await expect(page.getByRole("link", { name: "All writing", exact: true })).toBeVisible();
    await expect(page.locator(".writing-detail-next")).toBeVisible();
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", "/rss.xml");
    await expectNoHorizontalOverflow(page);
    expectNoRuntimeErrors(errors, "article detail");

    const missing = await context.newPage();
    await preparePage(missing, { width: 1440, height: 900 });
    const missingErrors = watchErrors(missing, [/status of 404/i]);
    const notFound = await missing.goto("/missing-page-for-e2e/", { waitUntil: "networkidle" });
    expect(notFound?.status()).toBe(404);
    await expect(missing.locator("main h1")).toContainText(/not found/i);
    await expect(missing.locator('nav[aria-label="Helpful links"] a')).toHaveCount(4);
    await expect(missing.locator('nav[aria-label="Primary navigation"]')).toBeVisible();
    await expectNoHorizontalOverflow(missing);
    expectNoRuntimeErrors(missingErrors, "404 route");
    await missing.close();
  });

  test("RSS feed matches published notes and every sitemap location resolves", async ({ page, request }) => {
    const indexResponse = await page.goto("/articles/", { waitUntil: "networkidle" });
    expect(indexResponse?.status()).toBe(200);

    const publishedPaths = await page.evaluate(() => {
      const paths = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href^="/articles/"]'))
        .map((anchor) => new URL(anchor.href).pathname)
        .filter((path) => /^\/articles\/[^/]+\/$/.test(path));
      return Array.from(new Set(paths));
    });
    expect(publishedPaths.length).toBeGreaterThan(0);

    const feedResponse = await request.get("/rss.xml");
    expect(feedResponse.status()).toBe(200);
    expect(feedResponse.headers()["content-type"]).toMatch(/xml/i);
    const feed = await feedResponse.text();
    expect(feed.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBeTruthy();
    expect(feed).toContain('<rss version="2.0"');
    expect(feed).toContain("<title>Hilmi Muktitama</title>");
    expect(feed).toContain('rel="self"');

    const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => match[1]);
    expect(items).toHaveLength(publishedPaths.length);

    const feedPaths = items.map((item) => {
      const link = item.match(/<link>([^<]+)<\/link>/)?.[1];
      expect(link, "RSS item link").toBeTruthy();
      return new URL(link as string).pathname;
    });
    expect(feedPaths).toEqual(publishedPaths);
    expect(new Set(feedPaths).size).toBe(feedPaths.length);

    for (const item of items) {
      expect(item).toMatch(/<title>[^<]+<\/title>/);
      expect(item).toMatch(/<pubDate>[^<]+<\/pubDate>/);
      expect(item).toMatch(/<description>[^<]*<\/description>/);
      expect(item).toMatch(/<guid isPermaLink="true">https?:\/\/[^<]+<\/guid>/);
    }

    const sitemapResponse = await request.get("/sitemap.xml");
    expect(sitemapResponse.status()).toBe(200);
    const sitemap = await sitemapResponse.text();
    const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => new URL(match[1]).pathname
    );
    expect(sitemapPaths.length).toBeGreaterThan(0);
    expect(sitemapPaths).not.toContain("/404/");

    for (const path of new Set([...sitemapPaths, ...publishedPaths])) {
      const locationResponse = await request.get(path);
      expect(locationResponse.status(), `sitemap location ${path}`).toBe(200);
    }
  });
});
