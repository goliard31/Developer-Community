/**
 * 登录 / 注册页左侧卡片里的「点阵蝴蝶」素材源。
 *
 * 它不是一张静态图片，而是每帧现画出来的一张 600x700 画布，再交给
 * lib/effects 既有的 ASCII / ordered-dither 管线（buildSampler + renderEffect）
 * 去采样和过滤。所以参数面板（滤镜 / 配色 / 尺寸 / 间距 …）对它和對照片素材
 * 完全一致，不需要为它单独写一套渲染逻辑。
 *
 * 造型来自用户提供的蝴蝶图（public/media/butterfly-source.png）：原图已由脚本
 * 预处理成「灰阶 + 压暗」——亮度从原图的 0.62~0.98 拉伸到 0.10~0.52，Alpha 保留。
 * 这样画布上只剩亮度信息，颜色统一由调色板查找表负责（原色 = 站点紫色阶），
 * 切换配色就是换蝴蝶的颜色。
 *
 * 明暗分工（用户要求「背景也是字符，只是颜色比蝴蝶浅」）：
 * - 背景：中明度紫（约 0.58~0.82 亮度）+ 柔光 + 26 块大小不一的亮斑，
 *   让每个采样格里都有明暗差异，ASCII 就会在整幅背景上落下浅色字符；
 * - 蝴蝶：压暗到约 0.10~0.52，字符更密、颜色更浓，和背景明显分开。
 *   背景**不要**改回近白——近白的亮度会被 ASCII 的 black 偏移整个滤掉，
 *   背景就只剩空白（见 lib/effects/render.ts 的 drawAscii）。
 *
 * 动画：左右两翅各绕体侧（画布水平中心）以约 1.15s 为周期扇动，翅尖同时朝上；
 * 整只蝴蝶缓慢漂浮、轻微摇摆与呼吸缩放，四周有微粒。prefers-reduced-motion
 * 时只画一帧静态（停在半展开、不漂移）。
 */

export const BUTTERFLY_W = 600;
export const BUTTERFLY_H = 700;

/** 用户提供的蝴蝶图（脚本预处理后的灰阶版，见文件头说明） */
export const BUTTERFLY_SRC = '/media/butterfly-source.png';

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** 一块柔和的亮斑 / 暗斑，用来打散平坦的背景渐变 */
function blob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** 背景：中明度紫渐变 + 柔光 + 亮暗斑。颜色无所谓，采样时只认亮度 */
function paintBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#9b83de');
  bg.addColorStop(0.52, '#bda6ea');
  bg.addColorStop(1, '#d6c8f5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 柔光：蝴蝶身后亮一档，把主体从背景里托出来
  const glow = ctx.createRadialGradient(0, -10, 30, 0, -10, 430);
  glow.addColorStop(0, 'rgba(255,255,255,.6)');
  glow.addColorStop(0.5, 'rgba(255,255,255,.2)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 亮斑 / 暗斑：打散平坦的渐变，让每个采样格都有明暗差异，
  // 背景才会整片都长出浅色字符（而不是一条渐变的亮带）
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399;
    const x = Math.cos(a * 1.7) * (110 + (i % 6) * 54);
    const y = Math.sin(a) * (140 + (i % 5) * 60);
    const r = 44 + ((i * 13) % 7) * 15;
    const kind = i % 3;
    const color =
      kind === 0
        ? 'rgba(240,234,253,.8)'
        : kind === 1
          ? 'rgba(216,205,247,.62)'
          : 'rgba(146,122,210,.4)';
    blob(ctx, x, y, r, color);
  }
}

function drawMotes(ctx: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 14; i++) {
    const s = i * 2.399;
    const rx = 130 + (i % 5) * 30;
    const ry = 170 + (i % 4) * 36;
    const x = Math.sin(t * (0.16 + (i % 3) * 0.05) + s) * rx;
    const y = Math.cos(t * (0.13 + (i % 4) * 0.04) + s * 1.7) * ry;
    ctx.fillStyle = `rgba(255,255,255,${(0.14 + 0.1 * (((i * 7) % 5) / 5)).toFixed(3)})`;
    circle(ctx, x, y, 2 + (i % 3));
  }
}

/** 蝴蝶图在源画布里的绘制宽度（画布 600 宽，留边距给 cover 裁切与扇动） */
const IMG_W = 570;
/** 最大扇动角（弧度，约 25°） */
const FLAP_MAX = 0.44;

/**
 * 画一帧蝴蝶。t 为秒；img 为预处理后的蝴蝶图（可能还没加载完，为 null 时只画背景）；
 * reduced 为 true 时画一帧静态（停在半展开、不漂移）。
 * 调用方每帧调用一次，然后把这块画布当普通图片喂给效果管线。
 */
export function paintButterfly(
  canvas: HTMLCanvasElement,
  t: number,
  img: HTMLImageElement | null,
  reduced: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  paintBackdrop(ctx, W, H);

  // 动画参数：f=1 两翅完全展开（最宽），f=0 收得最窄
  const period = 1.15;
  const twoPi = Math.PI * 2;
  const f = reduced ? 0.62 : 0.5 + 0.5 * Math.sin((t / period) * twoPi);
  const ox = reduced ? 0 : 15 * Math.sin(t * 0.37);
  const oy = reduced ? 0 : 10 * Math.cos(t * 0.29);
  const rot = reduced ? 0 : 0.055 * Math.sin(t * 0.23);
  const sc = reduced ? 1 : 1 + 0.02 * Math.sin(t * 0.61);
  const theta = FLAP_MAX * f;

  if (img && img.naturalWidth > 0) {
    const ar = img.naturalWidth / img.naturalHeight;
    const w = IMG_W;
    const h = w / ar;
    const top = -h / 2;

    ctx.save();
    ctx.translate(W / 2 + ox, H / 2 - 58 + oy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);

    // 1) 中间一条（身体所在）不旋转：盖住两翅的接缝
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w * 0.1, top - h * 0.25, w * 0.2, h * 1.5);
    ctx.clip();
    ctx.drawImage(img, -w / 2, top, w, h);
    ctx.restore();

    // 2) 左右两翅各绕体侧旋转。画布坐标系 y 向下，故左翅取正角、右翅取负角，
    //    两边的翅尖才会同时朝上。
    const halves: Array<{ x0: number; ang: number }> = [
      { x0: -w * 0.9, ang: theta },
      { x0: w * 0.1, ang: -theta },
    ];
    for (const half of halves) {
      const cw = w * 0.8;
      const ch = h * 1.7;
      const cy0 = top - h * 0.35;
      ctx.save();
      ctx.beginPath();
      ctx.rect(half.x0, cy0, cw, ch);
      ctx.clip();
      ctx.rotate(half.ang);
      ctx.drawImage(img, -w / 2, top, w, h);
      // 侧过去受光变少：收拢时压暗，扇起来又变亮
      ctx.fillStyle = `rgba(12,8,26,${(0.12 * (1 - f)).toFixed(3)})`;
      ctx.fillRect(half.x0, cy0, cw, ch);
      ctx.restore();
    }
    ctx.restore();
  }

  // 3. 漂浮微粒
  if (!reduced) drawMotes(ctx, t);

  ctx.restore();
}
