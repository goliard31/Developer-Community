/**
 * ASCII / Dither 效果的调色板定义。
 *
 * 每个调色板有四个色标（位置 0 / 0.4 / 0.74 / 1）。采样时把素材按亮度
 * 做一次渐变映射（先建 256 项查找表），再进入过滤阶段。
 */

export type PaletteId = 'original' | 'meadow' | 'blue' | 'amber' | 'lavender' | 'mono';

export interface PaletteDef {
  id: PaletteId;
  label: string;
  /** 四个色标；original 为 null（保持素材原色） */
  stops: [string, string, string, string] | null;
}

export const PALETTES: PaletteDef[] = [
  { id: 'original', label: '原色', stops: null },
  { id: 'meadow', label: '草甸', stops: ['#2B361F', '#677D45', '#AEBA78', '#E5E1BD'] },
  { id: 'blue', label: '湖蓝', stops: ['#192A4D', '#326AC5', '#A2C2F1', '#EDF3FC'] },
  { id: 'amber', label: '琥珀', stops: ['#3C200F', '#A74C15', '#EF9A46', '#F7E7CA'] },
  { id: 'lavender', label: '薰衣草', stops: ['#292144', '#6552AB', '#B3A5E4', '#F0ECFB'] },
  { id: 'mono', label: '单色', stops: ['#151515', '#575757', '#A6A6A6', '#ECECEC'] },
];

/** 色标位置固定为 0 / 0.4 / 0.74 / 1 */
const STOP_POS = [0, 0.4, 0.74, 1] as const;

export function paletteById(id: PaletteId): PaletteDef {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const rgbCache = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let c = rgbCache.get(hex);
  if (!c) {
    c = hexToRgb(hex);
    rgbCache.set(hex, c);
  }
  return c;
}

/**
 * 「原色」调色板在蝴蝶模式下的取值：站点紫色阶。
 * 蝴蝶的源画布是灰阶（颜色统一交给查找表），原色不能是 null，否则登录页会变灰。
 */
export const ORIGINAL_RAMP_STOPS: [string, string, string, string] = [
  '#2f254f',
  '#4a3581',
  '#7b5fe2',
  '#b39df0',
];

export const ORIGINAL_RAMP_LUT: Uint8ClampedArray = buildLut(ORIGINAL_RAMP_STOPS);

/**
 * 由四个色标构建 256 项查找表：下标 = 亮度 0..255，值 = 调色板颜色。
 * 返回 Uint8ClampedArray（RGBA 顺序，便于直接写回 ImageData）。
 */
export function buildLut(stops: [string, string, string, string]): Uint8ClampedArray {
  const cols = stops.map(rgb);
  const lut = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const L = i / 255;
    let seg = 0;
    while (seg < STOP_POS.length - 2 && L > STOP_POS[seg + 1]) seg++;
    const p0 = STOP_POS[seg];
    const p1 = STOP_POS[seg + 1];
    const t = p1 === p0 ? 0 : (L - p0) / (p1 - p0);
    const a = cols[seg];
    const b = cols[seg + 1];
    lut[i * 4] = a[0] + (b[0] - a[0]) * t;
    lut[i * 4 + 1] = a[1] + (b[1] - a[1]) * t;
    lut[i * 4 + 2] = a[2] + (b[2] - a[2]) * t;
    lut[i * 4 + 3] = 255;
  }
  return lut;
}
