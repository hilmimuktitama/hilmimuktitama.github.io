export function getEntrySlug(entry: { id: string }) {
  const slug = entry.id.replace(/\.mdx?$/, "");
  if (!slug) {
    throw new Error(`Content entry "${entry.id}" has an empty slug.`);
  }
  if (/[#?]/.test(slug)) {
    throw new Error(`Content entry "${entry.id}" has an unsafe slug: "#" and "?" are URL delimiters.`);
  }
  return slug;
}

export function assertUniqueSlugs(entries: Array<{ id: string }>, collection: string) {
  const seen = new Set<string>();
  for (const entry of entries) {
    const slug = getEntrySlug(entry);
    if (seen.has(slug)) {
      throw new Error(
        `Duplicate ${collection} slug "${slug}" (${entry.id}). Slugs must be unique after removing .md/.mdx.`
      );
    }
    seen.add(slug);
  }
}
