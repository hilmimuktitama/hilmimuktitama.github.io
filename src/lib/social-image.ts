import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const publicDirectory = join(process.cwd(), "public");
const font = {
  fontFiles: [
    join(publicDirectory, "fonts/HankenGrotesk-SemiBold.ttf"),
    join(process.cwd(), "src/assets/fonts/Newsreader-Regular.ttf")
  ],
  defaultFontFamily: "Hanken Grotesk",
  sansSerifFamily: "Hanken Grotesk",
  loadSystemFonts: false
};

const TITLE_MAX_WIDTH = 1060;
const TITLE_MAX_HEIGHT = 286;
const TITLE_MIN_SIZE = 24;

function sanitizeXml(value: string) {
  let safe = "";
  for (const character of String(value ?? "")) {
    const codePoint = character.codePointAt(0)!;
    if (
      codePoint === 0x9 ||
      codePoint === 0xa ||
      codePoint === 0xd ||
      (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
      (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
      (codePoint >= 0x10000 && codePoint <= 0x10ffff)
    ) {
      safe += character;
    }
  }
  return safe;
}

function escapeXml(value: string) {
  return sanitizeXml(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[character]!);
}

function textWidth(value: string, size: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="160"><text y="110" font-family="Newsreader" font-size="${size}" font-weight="400">${escapeXml(value)}</text></svg>`;
  return new Resvg(svg, { font }).getBBox()?.width ?? 0;
}

function splitLongWord(word: string, size: number) {
  const chunks: string[] = [];
  let rest = Array.from(word);

  while (rest.length > 0 && textWidth(rest.join(""), size) > TITLE_MAX_WIDTH) {
    let low = 1;
    let high = rest.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (textWidth(rest.slice(0, mid).join(""), size) <= TITLE_MAX_WIDTH) low = mid;
      else high = mid - 1;
    }
    chunks.push(rest.slice(0, low).join(""));
    rest = rest.slice(low);
  }

  if (rest.length > 0) chunks.push(rest.join(""));
  return chunks;
}

function wrapTitle(title: string, size: number) {
  const tokens: Array<{ text: string; glue: boolean }> = [];
  for (const word of sanitizeXml(title).split(/\s+/).filter(Boolean)) {
    splitLongWord(word, size).forEach((chunk, index) => {
      tokens.push({ text: chunk, glue: index > 0 });
    });
  }

  const lines: string[] = [];
  let current = "";
  for (const token of tokens) {
    if (!current) {
      current = token.text;
      continue;
    }
    const candidate = token.glue ? `${current}${token.text}` : `${current} ${token.text}`;
    if (textWidth(candidate, size) <= TITLE_MAX_WIDTH) current = candidate;
    else {
      lines.push(current);
      current = token.text;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fits(lines: string[], size: number) {
  return (
    lines.length * size * 1.16 <= TITLE_MAX_HEIGHT &&
    lines.every((line) => textWidth(line, size) <= TITLE_MAX_WIDTH)
  );
}

function truncateLine(line: string, size: number) {
  const characters = Array.from(line);
  while (characters.length > 0 && textWidth(`${characters.join("")}…`, size) > TITLE_MAX_WIDTH) {
    characters.pop();
  }
  return `${characters.join("")}…`;
}

/** Generate the same branded card for the site and each published article. */
export function createSocialImage(article?: { title: string; pubDate: Date }) {
  let svg = readFileSync(join(publicDirectory, "og-image.svg"), "utf8");
  if (article) {
    let size = 84;
    let lines = wrapTitle(article.title, size);

    while (size > TITLE_MIN_SIZE && !fits(lines, size)) {
      size -= 2;
      lines = wrapTitle(article.title, size);
    }

    if (!fits(lines, size)) {
      const maxLines = Math.max(1, Math.floor(TITLE_MAX_HEIGHT / (size * 1.16)));
      const wasTruncated = lines.length > maxLines;
      lines = lines.slice(0, maxLines);
      if (wasTruncated && lines.length > 0) {
        lines[lines.length - 1] = truncateLine(lines[lines.length - 1], size);
      }
    }

    const firstBaseline = 215 + size;
    const title = `<g id="card-title" font-family="Newsreader" font-size="${size}" font-weight="400" fill="#293dc3">${lines.map((line, index) => `<text x="64" y="${firstBaseline + index * size * 1.16}">${escapeXml(line)}</text>`).join("")}</g>`;
    const date = article.pubDate.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta"
    });

    svg = svg
      .replace(/<g id="card-title"[\s\S]*?<\/g>/, () => title)
      .replace(/(<text id="category"[^>]*>)[\s\S]*?<\/text>/, (_match, open) => `${open}WRITING</text>`)
      .replace(/(<text id="card-footer"[^>]*>)[\s\S]*?<\/text>/, (_match, open) => `${open}Published ${date}</text>`)
      .replace(/<g id="line-study"[\s\S]*?<\/g>/, "");
  }
  return Uint8Array.from(new Resvg(svg, { font }).render().asPng());
}
