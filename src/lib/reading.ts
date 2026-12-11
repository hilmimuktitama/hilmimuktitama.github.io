const WORDS_PER_MINUTE = 220;

export type ReadingTime = {
  words: number;
  minutes: number;
  label: string;
};

function stripFencedCode(source: string): string {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];
  let fence: { char: string; length: number } | null = null;

  for (const line of lines) {
    const match = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (match && match[1][0] === fence.char && match[1].length >= fence.length) {
        fence = null;
      }
      continue;
    }
    if (match) {
      fence = { char: match[1][0], length: match[1].length };
      continue;
    }
    kept.push(line);
  }

  return kept.join("\n");
}

/**
 * Estimate reading time from Markdown prose while ignoring code and markup.
 * Visible table cells and footnotes still count; link destinations and
 * reference definitions do not.
 */
export function getReadingTime(source: string, wordsPerMinute = WORDS_PER_MINUTE): ReadingTime {
  const prose = stripFencedCode(String(source ?? "").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ""))
    .replace(/(`+)(?:(?!\1)[\s\S])*?\1/g, " ")
    .replace(/^(\s*)\[\^[^\]]+\]:\s*/gm, "$1")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, " ")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/\[\^[^\]]+\]/g, " ")
    .replace(/<((?:https?|mailto|tel):[^>\s]+)>/gi, "$1")
    .replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^>]*)?>/g, " ")
    .replace(/[<>]/g, " ")
    .split("\n")
    .filter((line) => {
      if (/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)) return false;
      if (/^\s*\|\s*:?-{3,}:?\s*\|\s*$/.test(line)) return false;
      if (/^\s*\[(?!\^)[^\]]+\]:\s+\S/.test(line)) return false;
      if (/^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,}|=+)\s*$/.test(line)) return false;
      return true;
    })
    .map((line) =>
      line
        .replace(/^\s*\[\^[^\]]+\]:\s*/, "")
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        .replace(/\s+#+\s*$/, "")
        .replace(/^\s{0,3}(?:>\s?)+/, "")
        .replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/, "")
        .replace(/^\[[ xX]\]\s+/, "")
        .replace(/\|/g, " ")
    )
    .join("\n")
    .replace(/\\([\\`*_[\]{}()#+\-.!>])/g, "$1")
    .replace(/\*\*|__|~~/g, "")
    .replace(/(?<!\w)_|_(?!\w)/g, "")
    .replace(/[*~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const words = prose.match(/\S+/g)?.length ?? 0;
  const wpm = Number.isFinite(wordsPerMinute) ? Math.max(1, wordsPerMinute) : WORDS_PER_MINUTE;
  const minutes = Math.max(1, Math.ceil(words / wpm));

  return { words, minutes, label: `${minutes} min read` };
}
