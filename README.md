# Hilmi Muktitama

Public source for a static Astro profile site.

Requires Node.js 22.23.4 or newer. CI uses the latest Node.js 22 patch release.

## Commands

```bash
npm ci
npm run dev
npm run build
npm run verify:site
```

## Structure

- Add articles in `src/content/articles/`.
- Add projects in `src/content/projects/`.
- Update resume content in `src/content/resume/`.
- The homepage uses a Three.js r128 campus on desktop and an editorial layout below 768px. The entry point is `src/pages/index.astro`, with interaction code in `src/scripts/campus/` and styles in `src/styles/campus-cinema.css`. Both layouts use the native article reader.
- The site serves Three.js from `public/vendor/three.min.js` and publishes articles at `/rss.xml`.

The site has no database, CMS, or server runtime.

Everything committed to this repository is public source, including content omitted from the rendered site. Keep private case studies and internal evidence outside the repository. A content status or publication date controls rendering, not source visibility. Site verification rejects project files marked `private-case-study`.

## Sharing images

`npm run build` generates `/og-image.png` and one title-specific PNG for each published article under `/og/articles/`.

The sharing cards use `public/og-image.svg` with the Common Ground cream, cobalt, terracotta and mustard palette with architectural forms. Hanken Grotesk supplies the labels; a static Newsreader instance in `src/assets/fonts/` supplies the titles at build time. The Hanken Grotesk license is in `public/fonts/`; Newsreader’s license and source/conversion record are in `src/assets/fonts/`. The same Newsreader file is bundled for page typography. Rendering uses bundled fonts, with system-font loading disabled, and adds no browser runtime dependencies.

## Verification

Run the same build, site, and Chromium checks used for deployment:

```bash
npm audit --audit-level=high
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4324 npm run verify
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4324 npm run test:e2e:cross-browser
```

The consolidated Playwright suite covers the campus, mobile editorial navigation, reader controls, standalone pages and RSS. Run `npx playwright test` to exercise Chromium, Firefox and WebKit after building.

A push to `main` publishes the verified build through [GitHub Actions](https://github.com/hilmimuktitama/hilmimuktitama.github.io/actions/workflows/deploy.yml).

Local design studies, editable motion projects and review exports are ignored. They are not release dependencies. Verify the staged source in a clean export when those local files are present; production verification rejects `lab`, `motion`, `docs` and test-report directories in the deployed output.
