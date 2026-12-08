/**
 * ASCII / ordered-dither 效果的渲染层。
 *
 * 规格要点（全部数值见 docs/TECH_STACK.md 的「ASCII / Dither 效果」节）：
 * - ASCII：字符由空到满 `"  .,:;-=+xX08S#&@"`，先画（重着色后的）图、再画蒙版、
 *   最后画字符；墨色取采样色在 HSV 里提亮。
 * - Dither（ordered，Bayer 4×4）：按像素块采样 + 阈值抖动，写进小画布再关平滑放大。
 * - 蒙版：纵向渐变（0 / 42% / 100%），亮页用白、暗页用黑。
 */

import type { PaletteId } from './palettes';
import { luma, sourceSize, type Sampler, type Source } from './sampling';

export type EffectFilter = 'ascii' | 'dither';
export type InkTone = 'shadows' | 'highlights';

export interface EffectSettings {
  filter: EffectFilter;
  /** Mask effect 0-100 */
  mask: number;
  palette: PaletteId;
  inkTone: InkTone;
  /** Sampling strength 0-100 */
  strength: number;
  /** Size 0-100 */
  size: number;
  /** Spacing 0-100 */
  spacing: number;
}

export type EffectValues = Omit<EffectSettings, 'filter'>;

/** 每个 filter 各存一套推荐值；切 filter 时带回它自己那套 */
export const RECOMMENDED: Record<EffectFilter, EffectValues> = {
  ascii: { mask: 90, palette: 'original', inkTone: 'shadows', strength: 100, size: 37, spacing: 0 },
  dither: { mask: 88, palette: 'original', inkTone: 'shadows', strength: 100, size: 15, spacing: 0 },
};

export const FILTER_LABEL: Record<EffectFilter, string> = { ascii: 'ASCII', dither: 'Dither' };
export const TONE_LABEL: Record<InkTone, string> = { shadows: '暗部', highlights: '亮部' };

/** range(v,a,b) = a + (b-a)*v/100 */
export function range(v: number, a: number, b: number): number {
  return a + ((b - a) * v) / 100;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(v: number): number {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
}

const CHARS = '  .,:;-=+xX08S#&@';

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** 亮页：白 54/20/38%；暗页：黑 44/20/50%（本站为浅色主题） */
const MASK_BASE: [number, number, number] = [0.54, 0.2, 0.38];
const MASK_DARK_BASE: [number, number, number] = [0.44, 0.2, 0.5];
const MASK_COLOR_LIGHT: [number, number, number] = [255, 255, 255];
const MASK_COLOR_DARK: [number, number, number] = [0, 0, 0];

/** 蒙版值 v（0-100）→ 不透明度（0-1）；base 为 0-1 小数 */
function maskOpacity(v: number, base: number): number {
  return v <= 50 ? base * Math.pow(v / 50, 1.08) : base + (1 - base) * Math.pow((v - 50) / 50, 1.08);
}

/** 把 box 中的图按 cover-fit 画进 ctx；有调色板时先按亮度重着色 */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: Source,
  boxW: number,
  boxH: number,
  lut: Uint8ClampedArray | null,
): void {
  const [nw0, nh0] = sourceSize(img);
  const nw = nw0 || 1;
  const nh = nh0 || 1;
  const scale = Math.max(boxW / nw, boxH / nh);
  const dw = nw * scale;
  const dh = nh * scale;
  const dx = (boxW - dw) / 2;
  const dy = (boxH - dh) / 2;

  if (!lut) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  // 调色板：在离屏画布上按亮度做渐变映射后再绘制
  const maxSide = 1024;
  const k = Math.min(1, maxSide / Math.max(dw, dh));
  const ow = Math.max(1, Math.round(dw * k));
  const oh = Math.max(1, Math.round(dh * k));
  const off = document.createElement('canvas');
  off.width = ow;
  off.height = oh;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  octx.drawImage(img, 0, 0, ow, oh);
  const data = octx.getImageData(0, 0, ow, oh);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const L = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = lut[L * 4];
    px[i + 1] = lut[L * 4 + 1];
    px[i + 2] = lut[L * 4 + 2];
  }
  octx.putImageData(data, 0, 0);
  ctx.drawImage(off, dx, dy, dw, dh);
}

function drawMask(ctx: CanvasRenderingContext2D, boxW: number, boxH: number, maskValue: number, dark: boolean): void {
  const base = dark ? MASK_DARK_BASE : MASK_BASE;
  const color = dark ? MASK_COLOR_DARK : MASK_COLOR_LIGHT;
  const g = ctx.createLinearGradient(0, 0, 0, boxH);
  g.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},${maskOpacity(maskValue, base[0])})`);
  g.addColorStop(0.42, `rgba(${color[0]},${color[1]},${color[2]},${maskOpacity(maskValue, base[1])})`);
  g.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},${maskOpacity(maskValue, base[2])})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, boxW, boxH);
}

/** RGB(0-255) → HSV 提亮 → RGB(0-255) */
function lightenInk(r: number, g: number, b: number, s: number, tone: number): [number, number, number] {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const sat = max === 0 ? 0 : d / max;
  const v = Math.min(1, max + (1 - max) * (0.24 + 0.18 * s + 0.24 * tone));
  const s2 = Math.min(1, sat * (1 + 0.16 + 0.2 * s));
  const c = v * s2;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r2 = 0;
  let g2 = 0;
  let b2 = 0;
  if (h < 60) { r2 = c; g2 = x; }
  else if (h < 120) { r2 = x; g2 = c; }
  else if (h < 180) { g2 = c; b2 = x; }
  else if (h < 240) { g2 = x; b2 = c; }
  else if (h < 300) { r2 = x; b2 = c; }
  else { r2 = c; b2 = x; }
  return [Math.round((r2 + m) * 255), Math.round((g2 + m) * 255), Math.round((b2 + m) * 255)];
}

function drawAscii(
  ctx: CanvasRenderingContext2D,
  boxW: number,
  boxH: number,
  settings: EffectSettings,
  sampler: Sampler,
): void {
  const s = settings.strength / 100;
  const darkInk = settings.inkTone === 'shadows';
  const maxPx = boxW < 720 ? 22 : 24;
  const fontSize = Math.max(7, Math.round(range(settings.size, 7, maxPx)));

  ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let widest = 0;
  for (const ch of CHARS) widest = Math.max(widest, ctx.measureText(ch).width);
  const atM = ctx.measureText('@');
  const atH = (atM.actualBoundingBoxAscent || fontSize * 0.72) + (atM.actualBoundingBoxDescent || 0);

  const stepX = Math.max(range(settings.spacing, 8, 24), widest * 1.08);
  const rowH = Math.max(range(settings.spacing, 9, 26), atH * 1.12, fontSize * 1.04);

  const { low, high } = sampler;
  const mix = 0.72 + 0.14 * s;
  const black = 0.22 * s;
  const white = 1 - 0.08 * s;

  for (let row = 0, y = rowH / 2; y < boxH; row++, y += rowH) {
    for (let col = 0, x = stepX / 2; x < boxW; col++, x += stepX) {
      const [r, g, b] = sampler.sample(x, y);
      const L = luma(r, g, b);
      const raw = darkInk ? 1 - L : L;
      let normalized: number;
      if (high - low < 0.025) {
        normalized = raw;
      } else {
        normalized = clamp(darkInk ? (high - L) / (high - low) : (L - low) / (high - low), 0, 1);
      }
      const t = raw * (1 - mix) + normalized * mix;
      const lev = clamp((t - black) / (white - black), 0, 1);
      const tone = lev * (1 - s) + smoothstep(lev) * s;
      if (tone <= 0.02) continue;
      const char = CHARS[Math.round(tone * 16)];
      if (char === ' ') continue;
      const [ir, ig, ib] = lightenInk(r, g, b, s, tone);
      const alpha = clamp((0.12 + 0.7 * tone) * (0.72 + 0.28 * s), 0.06, 0.94);
      ctx.fillStyle = `rgba(${ir},${ig},${ib},${alpha})`;
      ctx.fillText(char, x, y);
    }
  }
}

function drawDither(
  ctx: CanvasRenderingContext2D,
  boxW: number,
  boxH: number,
  settings: EffectSettings,
  sampler: Sampler,
): void {
  const s = settings.strength / 100;
  const maxPx = boxW < 720 ? 7 : 9;
  const pixelSize = Math.max(2, Math.round(range(settings.size, 2, maxPx)));
  const patternScale = Math.max(1, Math.round(range(settings.spacing, 1, 4)));
  const levels = Math.max(2, Math.round(range(settings.strength, 8, 2)));
  const blend = range(settings.strength, 0.32, 1);
  const satFactor = 1 + 0.06 + 0.18 * s;

  const cols = Math.max(1, Math.ceil(boxW / pixelSize));
  const rows = Math.max(1, Math.ceil(boxH / pixelSize));
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext('2d', { willReadFrequently: true });
  if (!sctx) return;
  const out = sctx.createImageData(cols, rows);
  const px = out.data;

  for (let by = 0; by < rows; by++) {
    const y = (by + 0.5) * pixelSize;
    for (let bx = 0; bx < cols; bx++) {
      const x = (bx + 0.5) * pixelSize;
      const [sr, sg, sb] = sampler.sample(x, y);
      const L = 0.299 * sr + 0.587 * sg + 0.114 * sb;
      const m = BAYER[Math.floor(by / patternScale) % 4][Math.floor(bx / patternScale) % 4];
      const threshold = (m + 0.5) / 16;
      const i = (by * cols + bx) * 4;
      for (let c = 0; c < 3; c++) {
        const src = c === 0 ? sr : c === 1 ? sg : sb;
        // 饱和度偏离亮度
        const pushed = clamp(L + (src - L) * satFactor, 0, 255);
        const scaled = (pushed / 255) * (levels - 1);
        const frac = scaled - Math.floor(scaled);
        const q = Math.floor(scaled) + (frac > threshold ? 1 : 0);
        const target = (q / (levels - 1)) * 255;
        px[i + c] = pushed + (target - pushed) * blend;
      }
      px[i + 3] = 255;
    }
  }
  sctx.putImageData(out, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, boxW, boxH);
  ctx.imageSmoothingEnabled = true;
}

/** 主渲染入口。ctx 已被缩放到 CSS 像素坐标系。 */
export function renderEffect(
  ctx: CanvasRenderingContext2D,
  boxW: number,
  boxH: number,
  settings: EffectSettings,
  sampler: Sampler,
  img: Source,
  lut: Uint8ClampedArray | null,
): void {
  ctx.clearRect(0, 0, boxW, boxH);
  if (settings.filter === 'ascii') {
    drawCover(ctx, img, boxW, boxH, lut);
    drawMask(ctx, boxW, boxH, settings.mask, false);
    drawAscii(ctx, boxW, boxH, settings, sampler);
  } else {
    drawDither(ctx, boxW, boxH, settings, sampler);
    drawMask(ctx, boxW, boxH, settings.mask, false);
  }
}
