export const LINKEDIN_URL = "https://www.linkedin.com/in/hilmimuktitama";
export const GITHUB_URL = "https://github.com/hilmimuktitama";

function normalizeBase(raw: string | undefined): string {
  const value = String(raw ?? "").trim();
  if (!value || value === "/") return "/";
  return `/${value.replace(/^\/+|\/+$/g, "")}/`;
}

/**
 * Prefix a site path with the configured Astro base.
 *
 * Absolute URLs, protocol-relative URLs and hashes are returned unchanged.
 * Path segments are normalized so a relative or traversal-like input cannot
 * escape the base prefix.
 */
export function withBase(path: string) {
  const input = String(path ?? "");
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(input)) return input;

  const base = normalizeBase(import.meta.env.BASE_URL);
  const raw = input || "/";
  let clean = raw.startsWith("/") ? raw : `/${raw}`;

  if (base !== "/" && (clean === base.slice(0, -1) || clean.startsWith(base))) {
    clean = clean.slice(base.length - 1) || "/";
    if (!clean.startsWith("/")) clean = `/${clean}`;
  }

  const suffixAt = clean.search(/[?#]/);
  const pathname = suffixAt === -1 ? clean : clean.slice(0, suffixAt);
  const suffix = suffixAt === -1 ? "" : clean.slice(suffixAt);
  const trailingSlash = pathname.endsWith("/");
  const segments: string[] = [];

  for (const segment of pathname.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }

  const prefix = base === "/" ? "" : base.slice(0, -1);
  const joined = segments.join("/");
  if (!joined) return `${prefix}/${suffix}`;
  return `${prefix}/${joined}${trailingSlash ? "/" : ""}${suffix}`;
}
