export type ThemeName = "light" | "paper" | "dark";

export interface ThemePalette {
  bg: number;
  line: number;
  inkRgb: string;
  softRgb: string;
  meta: string;
  nextLabel: string;
  nextTheme: ThemeName;
}

export const THEME_PALETTES: Record<ThemeName, ThemePalette> = {
  light: {
    bg: 0xffffff,
    line: 0x182032,
    inkRgb: "24, 32, 50",
    softRgb: "36, 48, 74",
    meta: "#ffffff",
    nextLabel: "Paper",
    nextTheme: "paper"
  },
  paper: {
    bg: 0xf6f1e7,
    line: 0x2a2722,
    inkRgb: "27, 26, 23",
    softRgb: "58, 52, 42",
    meta: "#f6f1e7",
    nextLabel: "Dark",
    nextTheme: "dark"
  },
  dark: {
    bg: 0x12275a,
    line: 0xc1cee9,
    inkRgb: "232, 238, 252",
    softRgb: "6, 15, 40",
    meta: "#12275a",
    nextLabel: "Light",
    nextTheme: "light"
  }
};

export const FONT_STEPS: readonly number[] = [18, 20, 22];

export const LOGICAL_W = 2048;
export const VIEW_H = 2048;
export const BUFFER_H = 4096;
export const CANVAS_W = 1280;
export const CANVAS_H = 2560;
export const RES_SCALE = CANVAS_W / LOGICAL_W;

export const FLOOR_W = 14.5;
export const FLOOR_H = 14.6;
export const BASE_PLANE_X = -0.25;
export const BASE_PLANE_Z = -1.65;

export const FLOOR_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLOOR_FRAG = `
  uniform sampler2D uMap;
  uniform float uOffsetY;
  uniform float uFadeEdges;
  uniform float uOpacity;
  uniform vec4 uHoverUv;
  uniform float uHoverAmt;
  uniform vec3 uHoverInk;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    float inBand = step(uHoverUv.z, uv.y) * step(uv.y, uHoverUv.w);
    uv.x -= inBand * uHoverAmt * 0.009;
    vec2 sampleUv = vec2(uv.x, uv.y * 0.5 + uOffsetY);
    vec4 col = texture2D(uMap, sampleUv);
    float dimFactor = mix(1.0, mix(0.62, 1.06, inBand), uHoverAmt);
    col.a *= dimFactor;
    float uEnd = mix(uHoverUv.x, uHoverUv.y, uHoverAmt);
    float inUnderline = step(uHoverUv.x, vUv.x) * step(vUv.x, uEnd)
                      * step(uHoverUv.z, vUv.y) * step(vUv.y, uHoverUv.z + 0.0028);
    float barHalf = (uHoverUv.w - uHoverUv.z) * 0.34 * uHoverAmt;
    float barMid = (uHoverUv.z + uHoverUv.w) * 0.5;
    float inGutter = step(uHoverUv.x - 0.017, vUv.x) * step(vUv.x, uHoverUv.x - 0.012)
                   * step(barMid - barHalf, vUv.y) * step(vUv.y, barMid + barHalf);
    float accent = max(inUnderline, inGutter) * uHoverAmt * 0.88;
    col.rgb = mix(col.rgb, uHoverInk, accent);
    col.a = max(col.a, accent);
    if (uFadeEdges > 0.5) {
      float topFade = smoothstep(0.0, 0.085, 1.0 - vUv.y);
      float botFade = smoothstep(0.0, 0.065, vUv.y);
      col.a *= topFade * botFade;
    }
    col.a *= uOpacity;
    gl_FragColor = col;
  }
`;

export type EasingCurve = "snap" | "calm" | "fluid";

export function applyCurve(t: number, curve: EasingCurve = "fluid"): number {
  const x = Math.max(0, Math.min(1, t));
  if (curve === "snap") {
    const s = x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
    const q = 1 - Math.pow(1 - x, 4);
    return s * 0.42 + q * 0.58;
  }
  if (curve === "calm") {
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  }
  const quintInOut = x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  const quartOut = 1 - Math.pow(1 - x, 3.6);
  return quintInOut * 0.55 + quartOut * 0.45;
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    const test = curr ? `${curr} ${w}` : w;
    if (ctx.measureText(test).width > maxW && curr) {
      lines.push(curr);
      curr = w;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

export function parseReadMinutes(readTimeStr: string | undefined): number {
  const text = String(readTimeStr ?? "").trim();
  const match =
    text.match(/(-?\d[\d,]*(?:\.\d+)?)\s*(?:min|minute|m\b)/i) ??
    text.match(/^(-?\d[\d,]*(?:\.\d+)?)$/);
  if (!match) return 3;
  const minutes = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(minutes)) return 3;
  return Math.max(1, Math.trunc(minutes));
}
