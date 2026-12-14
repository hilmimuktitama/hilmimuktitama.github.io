/**
 * Descriptive accessible names for citation links whose visible text is a bare URL.
 *
 * Footnote definitions end with the source URL, which the markdown processor turns
 * into a link whose whole accessible name is that URL. A screen-reader user hears a
 * string of path segments instead of the source. The label below replaces the name
 * without touching the visible text, so the layout is unchanged.
 *
 * Keyed by URL: add an entry when a new footnote cites a bare URL. The plan is to
 * use descriptive link text in the markup instead; this map covers the three
 * articles that predate that convention.
 */
const CITATION_LABELS = new Map([
  // read-the-whole-thing
  [
    "https://arxiv.org/abs/2310.01798",
    "Huang et al., “Large Language Models Cannot Self-Correct Reasoning Yet”, ICLR 2024, arXiv:2310.01798"
  ],
  [
    "https://openreview.net/forum?id=RIu5lyNXjT",
    "Sclar et al., “Quantifying Language Models’ Sensitivity to Spurious Features in Prompt Design”, ICLR 2024, OpenReview"
  ],
  [
    "https://arxiv.org/abs/2502.17521",
    "Chen et al., “Recent Advances in Large Language Model Benchmarks against Data Contamination”, arXiv:2502.17521"
  ],
  // the-rupiah-is-now-part-of-my-ai-bill
  ["https://www.bi.go.id/en/statistik/informasi-kurs/jisdor/default.aspx", "Bank Indonesia, JISDOR rate table"],
  [
    "https://www.reuters.com/world/asia-pacific/prabowos-populist-policies-propel-doom-loop-indonesian-markets-2026-06-08/",
    "Reuters, “Prabowo’s populist policies propel a ‘doom-loop’ in Indonesian markets”"
  ],
  [
    "https://www.bi.go.id/id/publikasi/ruang-media/news-release/Pages/sp_2811626.aspx",
    "Bank Indonesia, “Cadangan Devisa Mei 2026 Tetap Kuat”"
  ],
  [
    "https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_2810726.aspx",
    "Bank Indonesia, “BI-Rate Increased by 50 bps to 5.25%”"
  ],
  [
    "https://www.reuters.com/world/asia-pacific/indonesia-central-bank-raises-interest-rates-by-more-than-expected-2026-05-20/",
    "Reuters, “Indonesia central bank raises interest rates by more than expected”"
  ],
  ["https://openai.com/api/pricing/", "OpenAI API pricing page"],
  ["https://github.com/QwenLM/Qwen3", "Qwen3 GitHub repository"],
  ["https://ai.google.dev/gemma/docs/core/model_card_4", "Google AI for Developers, Gemma 4 model card"],
  [
    "https://opensource.googleblog.com/2026/03/gemma-4-expanding-the-gemmaverse-with-apache-20.html",
    "Google Open Source Blog, “Gemma 4: expanding the Gemmaverse with Apache 2.0”"
  ],
  ["https://localai.computer/models/qwen-qwen3-32b", "LocalAI Computer, Qwen3 32B memory requirements"],
  // a-deterministic-linter-for-my-ai-second-brain
  ["https://github.com/karpathy/autoresearch", "Karpathy’s autoresearch repository README"],
  ["https://www.anthropic.com/research/building-effective-agents", "Anthropic, “Building effective agents”"],
  [
    "https://git-scm.com/book/en/v2/Customizing-Git-Git-Hooks",
    "Git documentation, “Customizing Git - Git Hooks”"
  ],
  ["https://json-schema.org/overview/what-is-jsonschema", "JSON Schema, “What is JSON Schema?”"],
  ["https://platform.openai.com/docs/guides/evals", "OpenAI Platform documentation, “Working with evals”"]
]);

const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/** Name citation links whose visible text is exactly the URL. */
export function citationLinkNames() {
  return {
    name: "citation-link-names",
    element: {
      filter: ["a"],
      visit(node, ctx) {
        const href = node.properties?.href;
        if (typeof href !== "string") return;
        const label = CITATION_LABELS.get(href);
        if (!label) return;
        if (normalize(ctx.textContent(node)) !== href) return;
        // WCAG 2.5.3 (Label in Name): the accessible name has to contain the visible
        // text, so the URL stays at the end of the name after the description.
        ctx.setProperty(node, "aria-label", `${label} — ${href}`);
      }
    }
  };
}
