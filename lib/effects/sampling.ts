/**
 * ASCII / Dither 效果的采样层。
 *
 * 规格：把素材 cover-fit 进「box」（素材在页面上的渲染尺寸），再画进约 480px
 * 长边的采样画布；每个采样点 = box 中某点下方的像素，合成到白底上；有调色板时
 * 先用 256 项查找表重着色该画布；每帧取约 12,000 个均匀采样点求亮度 8/92
 * 百分位，作为归一化的 low / high。
 */

/** 效果管线的素材源：图片、视频，或每帧现画的画布（登录页的蝴蝶） */
export type Source = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;

export interface Sampler {
  /** 采样画布像素（RGBA，已合成白底并按需重着色） */
  data: Uint8ClampedArray;
  width: number;
  height: number;
  /** box 坐标 → 采样画布坐标（小数，调用方自行取整） */
  toSample(x: number, y: number): [number, number];
  /** 亮度 8 百分位 */
  low: number;
  /** 亮度 92 百分位 */
  high: number;
  /** 读 box 中某点的颜色（0-255 RGB） */
  sample(x: number, y: number): [number, number, number];
}

const LONG_SIDE = 480;
const SAMPLE_COUNT = 12000;

/** 亮度（0-1） */
export function luma(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** 图片、视频或画布的原始像素尺寸 */
export function sourceSize(img: Source): [number, number] {
  const nw = (img as HTMLImageElement).naturalWidth || (img as HTMLVideoElement).videoWidth || (img as HTMLCanvasElement).width || 0;
  const nh = (img as HTMLImageElement).naturalHeight || (img as HTMLVideoElement).videoHeight || (img as HTMLCanvasElement).height || 0;
  return [nw, nh];
}

export function buildSampler(
  img: Source,
  boxW: number,
  boxH: number,
  lut: Uint8ClampedArray | null,
): Sampler {
  const [nw0, nh0] = sourceSize(img);
  const nw = nw0 || 1;
  const nh = nh0 || 1;
  const sw = nw >= nh ? LONG_SIDE : Math.max(1, Math.round((LONG_SIDE * nw) / nh));
  const sh = nw >= nh ? Math.max(1, Math.round((LONG_SIDE * nh) / nw)) : LONG_SIDE;

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.drawImage(img, 0, 0, sw, sh);
  }
  const img2 = ctx ? ctx.getImageData(0, 0, sw, sh) : null;
  const data = img2 ? img2.data : new Uint8ClampedArray(sw * sh * 4);

  // 合成到白底
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    data[i] = data[i] * a + 255 * (1 - a);
    data[i + 1] = data[i + 1] * a + 255 * (1 - a);
    data[i + 2] = data[i + 2] * a + 255 * (1 - a);
    data[i + 3] = 255;
  }
  // 有调色板时按亮度重着色
  if (lut) {
    for (let i = 0; i < data.length; i += 4) {
      const L = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      data[i] = lut[L * 4];
      data[i + 1] = lut[L * 4 + 1];
      data[i + 2] = lut[L * 4 + 2];
    }
  }

  // cover-fit 映射：box 中的点 → 素材像素 → 采样画布坐标
  const scale = Math.max(boxW / nw, boxH / nh);
  const dw = nw * scale;
  const dh = nh * scale;
  const dx = (boxW - dw) / 2;
  const dy = (boxH - dh) / 2;
  const kx = sw / nw;
  const ky = sh / nh;

  function toSample(x: number, y: number): [number, number] {
    return [((x - dx) / scale) * kx, ((y - dy) / scale) * ky];
  }

  function sample(x: number, y: number): [number, number, number] {
    const [sx, sy] = toSample(x, y);
    const px = Math.min(sw - 1, Math.max(0, Math.round(sx)));
    const py = Math.min(sh - 1, Math.max(0, Math.round(sy)));
    const i = (py * sw + px) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  }

  // 约 12,000 个均匀采样点求亮度百分位
  const cols = Math.max(1, Math.round(Math.sqrt((SAMPLE_COUNT * boxW) / Math.max(1, boxH))));
  const rows = Math.max(1, Math.round(SAMPLE_COUNT / cols));
  const lumas: number[] = [];
  for (let r = 0; r < rows; r++) {
    const by = ((r + 0.5) / rows) * boxH;
    for (let c = 0; c < cols; c++) {
      const bx = ((c + 0.5) / cols) * boxW;
      const [pr, pg, pb] = sample(bx, by);
      lumas.push(luma(pr, pg, pb));
    }
  }
  lumas.sort((a, b) => a - b);
  const at = (q: number) => lumas[Math.min(lumas.length - 1, Math.floor(q * lumas.length))] ?? 0;

  return { data, width: sw, height: sh, toSample, sample, low: at(0.08), high: at(0.92) };
}
