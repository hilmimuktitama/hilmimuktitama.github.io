import { FONT_STEPS, type ThemeName } from "./config";

export interface BookmarkableEssay {
  slug?: string;
}

const BOOKMARK_MIN = 0.04;
const BOOKMARK_MAX = 0.94;

function roundBookmark(ratio: number) {
  return Math.round(ratio * 10000) / 10000;
}

export function detectInitialTheme(): ThemeName {
  try {
    const surface = localStorage.getItem("campus-surface");
    if (surface === "paper" || surface === "light" || surface === "dark") {
      return surface;
    }
  } catch {
    // Ignore storage access errors in private contexts.
  }
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function detectInitialFontStep(): number {
  try {
    const raw = localStorage.getItem("campus-font-step");
    if (raw !== null && raw.trim() !== "") {
      const savedStep = Number(raw);
      if (Number.isInteger(savedStep) && savedStep >= 0 && savedStep < FONT_STEPS.length) {
        return savedStep;
      }
    }
  } catch {
    // Ignore storage access errors in private contexts.
  }
  return 1;
}

export function saveFontStep(step: number): void {
  try {
    localStorage.setItem("campus-font-step", String(step));
  } catch {
    // Ignore storage access errors in private contexts.
  }
}

export function saveEssayBookmark(essay: BookmarkableEssay | null | undefined, ratio: number): void {
  if (!essay || !essay.slug) return;
  try {
    const key = `campus-bookmark:${essay.slug}`;
    const rounded = roundBookmark(ratio);
    if (!Number.isFinite(rounded) || rounded <= BOOKMARK_MIN || rounded >= BOOKMARK_MAX) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, rounded.toFixed(4));
    }
  } catch {
    // Ignore storage access errors in private contexts.
  }
}

export function loadEssayBookmark(essay: BookmarkableEssay | null | undefined): number {
  if (!essay || !essay.slug) return 0;
  try {
    const val = Number(localStorage.getItem(`campus-bookmark:${essay.slug}`));
    return val > BOOKMARK_MIN && val < BOOKMARK_MAX ? val : 0;
  } catch {
    return 0;
  }
}
