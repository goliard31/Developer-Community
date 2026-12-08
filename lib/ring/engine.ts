/**
 * 环形卡片两视图渲染引擎（WebGL2）。
 *
 * 与 React 完全解耦：组件只负责传参（settings / view / 交互意图），
 * 引擎自己跑 requestAnimationFrame 循环、维护补间状态，并在销毁时清理所有 GL 资源。
 */

import {
  CARDS_FRAG,
  CARDS_VERT,
  COMPOSITE_FRAG,
  COMPOSITE_VERT,
  PALETTES,
} from './shaders';

/** 环形几何常量（规格默认值）。 */
export const RING = {
  n: 22,
  w: 180,
  h: 300,
  gap: 18,
  cols: 96,
  /** 每侧多出的模糊余量列数 */
  margin: 1,
} as const;

/** 画布高度基准：低于它缩小、高于它放大，让卡片在整屏 hero 下也占满画面。 */
const SCALE_BASE_H = 760;
const SCALE_MIN = 0.7;
const SCALE_MAX = 1.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const STEP = RING.w + RING.gap; // 198
const RADIUS = (RING.n * STEP) / (2 * Math.PI); // ≈ 693.1
const TOTAL_COLS = RING.cols + RING.margin * 2; // 98
const VERTS_PER_CARD = TOTAL_COLS * 6;
const TEX_SIZE = 512;
const INTRO_CARDS = 16;
const INTRO_MS = 2800;

export interface RingSettings {
  /** Inside 眼睛到正面卡的距离 */
  perspectiveIn: number;
  /** Outside 眼睛到正面卡的距离 */
  perspectiveOut: number;
  /** Inside 玻璃带宽度 */
  rim: number;
  /** Inside 色散百分比 */
  dispersion: number;
  /** Outside 景深半径（屏幕像素） */
  blur: number;
  /** Outside 远侧渐隐 0..1 */
  fade: number;
  /** superellipse 圆角半径 */
  corner: number;
  /** 流场速度百分比 */
  flow: number;
}

export type RingView = 'inside' | 'outside';

export interface RingEngineHooks {
  /** 点按（非拖拽）某张卡片；wasFront 表示点的是否是当前前置卡片 */
  onTap?: (card: number, wasFront: boolean) => void;
  /** 前置卡片序号变化 */
  onFrontChange?: (card: number) => void;
}

/* ---------------------------------- 补间工具 --------------------------------- */

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number): number => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const diff = sampleX(t) - x;
      if (Math.abs(diff) < 1e-6) break;
      const d = dX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= diff / d;
    }
    return sampleY(Math.min(1, Math.max(0, t)));
  };
}

const EASE_SWITCH = cubicBezier(0.65, 0, 0.35, 1);
const EASE_FLIP = cubicBezier(0.3, 0, 0.6, 1);
const EASE_SNAP = cubicBezier(0.25, 0.6, 0.2, 1);
const EASE_INTRO = cubicBezier(0.4, 0, 0.12, 1);
const EASE_FRONT = cubicBezier(0.25, 0.6, 0.2, 1);

interface Tween {
  from: number;
  to: number;
  start: number;
  dur: number;
  ease: (t: number) => number;
}

/** 弧向位置按圆周缠绕到 [-N*step/2, N*step/2)。 */
export function wrapS(s: number): number {
  const half = (RING.n * STEP) / 2;
  const total = RING.n * STEP;
  return ((s + half) % total + total) % total - half;
}

/** 由弧向位置算屏幕坐标（CPU 版，用于命中测试）。 */
function project(s: number, bend: number, P: number): { x: number; z: number } {
  const c = bend / RADIUS;
  if (Math.abs(c) < 1e-9) return { x: s, z: 0 };
  const a = s * c;
  return { x: Math.sin(a) / c, z: (1 - Math.cos(a)) / c };
}

/* ---------------------------------- 引擎 --------------------------------- */

export class RingEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly hooks: RingEngineHooks;
  private readonly reduced: boolean;

  private gl: WebGL2RenderingContext | null = null;
  private cardsProgram: WebGLProgram | null = null;
  private compositeProgram: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private quadVbo: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private quadVao: WebGLVertexArrayObject | null = null;
  private fbo: WebGLFramebuffer | null = null;
  private fboTexture: WebGLTexture | null = null;
  private picTexture: WebGLTexture | null = null;
  private picCount = 0;
  private uniforms = new Map<string, WebGLUniformLocation | null>();

  private width = 0;
  private height = 0;
  private worldScale = 1;   // 世界→屏幕整体缩放（随画布高度）
  private dpr = 1;

  private raf = 0;
  private last = 0;
  private disposed = false;
  private visible = true;
  private introPlayed = false;

  /** 当前补间 / 状态 */
  private offset = 0;
  private bend = 1;
  private flip = 0;
  private phi = 0.37;
  private view: RingView = 'inside';
  private bendTween: Tween | null = null;
  private flipTween: Tween | null = null;
  private offsetTween: Tween | null = null;
  private pressCard = -1;
  private pressAmount = 1;
  private pressTween: Tween | null = null;

  private settings: RingSettings;
  private frontCard = 0;
  /** 调试模式：?ringdebug=1 时按卡片序号输出灰度。 */
  private debug = 0;

  /** 拖拽状态 */
  private dragging = false;
  private dragStartX = 0;
  private dragStartOffset = 0;
  private dragMoved = 0;
  private dragLastX = 0;
  private dragLastT = 0;
  private dragVelocity = 0;
  private pointerId: number | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    pictures: string[],
    settings: RingSettings,
    hooks: RingEngineHooks = {},
    reduced = false,
  ) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.settings = settings;
    this.reduced = reduced;
    if (typeof location !== 'undefined' && /[?&]ringdebug=1/.test(location.search)) {
      this.debug = 1;
    }

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WEBGL2_UNAVAILABLE');
    this.gl = gl;

    this.buildPrograms();
    this.buildGeometry();
    this.loadPictures(pictures);
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }

  /* ------------------------------ 初始化 ------------------------------ */

  private compile(type: number, source: string): WebGLShader {
    const gl = this.gl!;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) ?? 'unknown';
      gl.deleteShader(sh);
      throw new Error(`SHADER_COMPILE_FAILED: ${log}`);
    }
    return sh;
  }

  private link(vertSrc: string, fragSrc: string): WebGLProgram {
    const gl = this.gl!;
    const program = gl.createProgram()!;
    const vs = this.compile(gl.VERTEX_SHADER, vertSrc);
    const fs = this.compile(gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) ?? 'unknown';
      gl.deleteProgram(program);
      throw new Error(`PROGRAM_LINK_FAILED: ${log}`);
    }
    return program;
  }

  private loc(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    return this.gl!.getUniformLocation(program, name);
  }

  private buildPrograms() {
    const gl = this.gl!;
    this.cardsProgram = this.link(CARDS_VERT, CARDS_FRAG);
    this.compositeProgram = this.link(COMPOSITE_VERT, COMPOSITE_FRAG);
    for (const name of [
      'uOffset', 'uBend', 'uP', 'uStep', 'uR', 'uN', 'uW', 'uH', 'uCols',
      'uPressCard', 'uPressAmount', 'uResolution', 'uScale', 'uFlip', 'uPhi', 'uCorner',
      'uBlur', 'uFade', 'uPicCount', 'uTexW', 'uPics', 'uPal', 'uDebug',
    ]) {
      this.uniforms.set(`cards:${name}`, this.loc(this.cardsProgram!, name));
    }
    for (const name of ['uCards', 'uResolution', 'uRim', 'uDispersion']) {
      this.uniforms.set(`comp:${name}`, this.loc(this.compositeProgram!, name));
    }

    // 调色板上传（sRGB，片元里再转线性）
    const flat = new Float32Array(24 * 3);
    for (let i = 0; i < PALETTES.length; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const hex = PALETTES[i][j];
        const n = parseInt(hex.slice(1), 16);
        flat[(i * 4 + j) * 3 + 0] = ((n >> 16) & 255) / 255;
        flat[(i * 4 + j) * 3 + 1] = ((n >> 8) & 255) / 255;
        flat[(i * 4 + j) * 3 + 2] = (n & 255) / 255;
      }
    }
    gl.useProgram(this.cardsProgram);
    gl.uniform3fv(this.uniforms.get('cards:uPal')!, flat);
    gl.useProgram(null);
  }

  private buildGeometry() {
    const gl = this.gl!;

    // 卡片几何：每卡 TOTAL_COLS 列 × 2 三角形
    const data = new Float32Array(VERTS_PER_CARD * RING.n * 4);
    let o = 0;
    const corners: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ];
    for (let card = 0; card < RING.n; card += 1) {
      for (let col = 0; col < TOTAL_COLS; col += 1) {
        for (const [cx, cy] of corners) {
          data[o++] = card;
          data[o++] = col;
          data[o++] = cx;
          data[o++] = cy;
        }
      }
    }

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = 4 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 1, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, stride, 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 8);
    gl.bindVertexArray(null);

    // 全屏四边形
    this.quadVao = gl.createVertexArray();
    gl.bindVertexArray(this.quadVao);
    this.quadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // 离屏纹理 + FBO
    this.fboTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.fboTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fboTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private loadPictures(urls: string[]) {
    const gl = this.gl!;
    const list = urls.filter(Boolean).slice(0, 24);
    this.picTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.picTexture);
    gl.texImage3D(
      gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, TEX_SIZE, TEX_SIZE, Math.max(1, list.length),
      0, gl.RGBA, gl.UNSIGNED_BYTE, null,
    );
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);

    // 纹理层必须与 urls 数组下标一一对应：shader 用 mod(cardId, uPicCount) 取层，
    // 而标题用 items[front % items.length]，两边都假定「层序 == pictures 数组序」。
    // 早期版本在 img.onload 里用递增 slot 占层（按网络返回顺序），
    // 三张封面谁先回来谁占第 0 层 → 标题与图片随机错位。
    // 现在改为：等全部 settle 后，把成功加载的图片按下标排序再密集占层。
    if (list.length === 0) {
      this.picCount = 0;
      return;
    }
    const loaded: Array<{ index: number; img: HTMLImageElement }> = [];
    let settled = 0;
    const settle = () => {
      settled += 1;
      if (settled < list.length) return;
      if (this.disposed || !this.gl) return;
      loaded.sort((a, b) => a.index - b.index);
      let slot = 0;
      for (const { img } of loaded) {
        const c = document.createElement('canvas');
        c.width = TEX_SIZE;
        c.height = TEX_SIZE;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        const scale = Math.max(TEX_SIZE / img.width, TEX_SIZE / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (TEX_SIZE - dw) / 2, (TEX_SIZE - dh) / 2, dw, dh);
        try {
          this.gl.bindTexture(this.gl.TEXTURE_2D_ARRAY, this.picTexture);
          this.gl.texSubImage3D(
            this.gl.TEXTURE_2D_ARRAY, 0, 0, 0, slot, TEX_SIZE, TEX_SIZE, 1,
            this.gl.RGBA, this.gl.UNSIGNED_BYTE, c,
          );
          slot += 1;
        } catch {
          /* 单张失败不影响整体 */
        }
      }
      this.picCount = slot;
      if (slot > 0) this.gl.generateMipmap(this.gl.TEXTURE_2D_ARRAY);
    };
    list.forEach((url, index) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loaded.push({ index, img });
        settle();
      };
      img.onerror = () => {
        /* 忽略：该图片不占层 */
        settle();
      };
      img.src = url;
    });
  }

  /* ------------------------------ 尺寸 ------------------------------ */

  resize() {
    const gl = this.gl;
    if (!gl) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = w;
    this.canvas.height = h;
    // 世界→屏幕缩放：卡片基准 180×300 是按「画布约 760 CSS 像素高」设计的，
    // 整屏 hero 下画布可能是 700~1200px 高，按高度等比放大才不会显得又小又空。
    this.worldScale = clamp(rect.height / SCALE_BASE_H, SCALE_MIN, SCALE_MAX);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }

  /* ------------------------------ 对外接口 ------------------------------ */

  setSettings(next: RingSettings) {
    this.settings = next;
  }

  setView(view: RingView) {
    if (view === this.view) return;
    this.view = view;
    const now = performance.now();
    const to = view === 'inside' ? 1 : -1;
    if (this.reduced) {
      this.bend = to;
      this.bendTween = null;
      this.flip = view === 'outside' ? 1 : 0;
      this.flipTween = null;
      return;
    }
    this.bendTween = { from: this.bend, to, start: now, dur: 1100, ease: EASE_SWITCH };
    this.flipTween = {
      from: this.flip,
      to: view === 'outside' ? 1 : 0,
      start: now,
      dur: 1800,
      ease: EASE_FLIP,
    };
  }

  /** 键盘 / 外部导航：把相邻卡片带到正面。 */
  step(direction: number) {
    const front = this.frontCard;
    const next = ((Math.round(front + direction) % RING.n) + RING.n) % RING.n;
    this.bringToFront(next);
  }

  bringToFront(card: number) {
    const target = card * STEP;
    const from = this.offset;
    const dist = Math.abs(target - from);
    if (dist < 0.5) return;
    const now = performance.now();
    const dur = this.reduced ? 200 : 760;
    this.offsetTween = { from, to: target, start: now, dur, ease: EASE_FRONT };
  }

  /** 进入视口时的一次性扫入动画（16 张卡 / 2800ms）。 */
  playIntro() {
    if (this.reduced || this.introPlayed || this.offsetTween) return;
    this.introPlayed = true;
    const now = performance.now();
    this.offset = INTRO_CARDS * STEP;
    this.offsetTween = {
      from: INTRO_CARDS * STEP,
      to: 0,
      start: now,
      dur: INTRO_MS,
      ease: EASE_INTRO,
    };
  }

  stopIntro() {
    if (this.offsetTween && this.offsetTween.dur === INTRO_MS) {
      this.offsetTween = null;
    }
  }

  /** 当前前置卡片序号。 */
  getFrontCard(): number {
    return this.frontCard;
  }

  setVisible(v: boolean) {
    this.visible = v;
  }

  /** 命中测试：返回该点最靠近镜头的卡片序号，没有则 -1。 */
  cardAt(clientX: number, clientY: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const sx = px - rect.width / 2;
    const sy = rect.height / 2 - py;
    const P = this.perspective();
    let best = -1;
    let bestZ = -Infinity;
    for (let i = 0; i < RING.n; i += 1) {
      const cardS = wrapS(i * STEP - this.offset);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let z = 0;
      for (const [dx, dy] of [
        [-RING.w / 2, -RING.h / 2],
        [RING.w / 2, -RING.h / 2],
        [RING.w / 2, RING.h / 2],
        [-RING.w / 2, RING.h / 2],
      ] as [number, number][]) {
        const pr = project(cardS + dx, this.bend, P);
        const scale = (P / Math.max(P - pr.z, 1)) * this.worldScale;
        const x = pr.x * scale;
        const y = dy * scale;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        z = pr.z;
      }
      if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY && z > bestZ) {
        bestZ = z;
        best = i;
      }
    }
    return best;
  }

  /* ------------------------------ 指针交互 ------------------------------ */

  onPointerDown(clientX: number, clientY: number, pointerId: number) {
    const card = this.cardAt(clientX, clientY);
    this.dragging = true;
    this.pointerId = pointerId;
    this.dragStartX = clientX;
    this.dragLastX = clientX;
    this.dragStartOffset = this.offset;
    this.dragMoved = 0;
    this.dragLastT = performance.now();
    this.dragVelocity = 0;
    this.offsetTween = null;
    if (card >= 0) {
      this.pressCard = card;
      const now = performance.now();
      this.pressTween = { from: this.pressAmount, to: 0.95, start: now, dur: 140, ease: EASE_SNAP };
    }
  }

  onPointerMove(clientX: number) {
    if (!this.dragging) return;
    const dx = clientX - this.dragLastX;
    const now = performance.now();
    const dt = Math.max(1, now - this.dragLastT);
    this.dragVelocity = dx / dt; // px/ms
    this.dragLastX = clientX;
    this.dragLastT = now;
    this.dragMoved += Math.abs(dx);
    // 一行对一像素：向右拖 → 卡片右移 → offset 减小
    this.offset = this.dragStartOffset - (clientX - this.dragStartX);
  }

  onPointerUp(clientX: number) {
    if (!this.dragging) return;
    this.dragging = false;
    this.pointerId = null;
    const now = performance.now();
    this.pressTween = { from: this.pressAmount, to: 1, start: now, dur: 320, ease: EASE_SNAP };

    const tapped = this.dragMoved < 6 && this.pressCard >= 0;
    const card = this.pressCard;
    const wasFront = card === this.frontCard;
    if (tapped && card >= 0) {
      this.hooks.onTap?.(card, wasFront);
      this.pressCard = -1;
      return;
    }
    this.pressCard = -1;

    // 释放滑行 + 吸附到最近卡片
    const glide = this.offset - this.dragVelocity * 260;
    const snapped = Math.round(glide / STEP) * STEP;
    const dist = Math.abs(snapped - this.offset);
    if (dist < 0.5) {
      this.offsetTween = null;
      return;
    }
    const dur = this.reduced ? 200 : Math.min(1100, Math.max(420, dist * 1.6));
    this.offsetTween = { from: this.offset, to: snapped, start: now, dur, ease: EASE_SNAP };
  }

  cancelPointer() {
    if (!this.dragging) return;
    this.dragging = false;
    this.pointerId = null;
    this.pressCard = -1;
    const now = performance.now();
    this.pressTween = { from: this.pressAmount, to: 1, start: now, dur: 320, ease: EASE_SNAP };
  }

  /* ------------------------------ 主循环 ------------------------------ */

  private perspective(): number {
    const { perspectiveIn, perspectiveOut } = this.settings;
    const t = (1 - this.bend) / 2;
    return perspectiveIn + (perspectiveOut - perspectiveIn) * t;
  }

  private update(dt: number, now: number) {
    // 视图切换
    if (this.bendTween) {
      const t = (now - this.bendTween.start) / this.bendTween.dur;
      if (t >= 1) {
        this.bend = this.bendTween.to;
        this.bendTween = null;
      } else {
        this.bend = this.bendTween.from + (this.bendTween.to - this.bendTween.from) * this.bendTween.ease(t);
      }
    }
    if (this.flipTween) {
      const t = (now - this.flipTween.start) / this.flipTween.dur;
      if (t >= 1) {
        this.flip = this.flipTween.to;
        this.flipTween = null;
      } else {
        this.flip = this.flipTween.from + (this.flipTween.to - this.flipTween.from) * this.flipTween.ease(t);
      }
    }
    // 位移补间
    if (this.offsetTween) {
      const t = (now - this.offsetTween.start) / this.offsetTween.dur;
      if (t >= 1) {
        this.offset = this.offsetTween.to;
        this.offsetTween = null;
      } else {
        this.offset =
          this.offsetTween.from + (this.offsetTween.to - this.offsetTween.from) * this.offsetTween.ease(t);
      }
    }
    // 按压
    if (this.pressTween) {
      const t = (now - this.pressTween.start) / this.pressTween.dur;
      if (t >= 1) {
        this.pressAmount = this.pressTween.to;
        this.pressTween = null;
      } else {
        this.pressAmount =
          this.pressTween.from + (this.pressTween.to - this.pressTween.from) * this.pressTween.ease(t);
      }
    }
    // 流场角度逐帧累加（改 Flow 不会跳变）；一圈 17.07s @ Flow=20
    if (!this.reduced && this.settings.flow > 0) {
      this.phi += (dt * Math.PI * 2 * (this.settings.flow / 20)) / 17.07;
    }

    const front = ((Math.round(this.offset / STEP) % RING.n) + RING.n) % RING.n;
    if (front !== this.frontCard) {
      this.frontCard = front;
      this.hooks.onFrontChange?.(front);
    }
  }

  private render() {
    const gl = this.gl;
    if (!gl || this.width === 0 || this.height === 0) return;
    const s = this.settings;
    const P = this.perspective();
    const insideAmt = Math.max(0, Math.min(1, this.bend));
    const outsideAmt = Math.max(0, Math.min(1, -this.bend));

    // ---------- 第一趟：卡片 → 离屏纹理 ----------
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.cardsProgram);
    const cu = (n: string) => this.uniforms.get(`cards:${n}`)!;
    gl.uniform1f(cu('uOffset'), this.offset);
    gl.uniform1f(cu('uBend'), this.bend);
    gl.uniform1f(cu('uP'), P);
    gl.uniform1f(cu('uStep'), STEP);
    gl.uniform1f(cu('uR'), RADIUS);
    gl.uniform1f(cu('uN'), RING.n);
    gl.uniform1f(cu('uW'), RING.w);
    gl.uniform1f(cu('uH'), RING.h);
    gl.uniform1f(cu('uCols'), RING.cols);
    gl.uniform1f(cu('uFlip'), this.flip);
    gl.uniform1f(cu('uPhi'), this.phi);
    gl.uniform1f(cu('uCorner'), s.corner);
    gl.uniform1f(cu('uBlur'), s.blur * outsideAmt);
    gl.uniform1f(cu('uFade'), s.fade * outsideAmt);
    gl.uniform1f(cu('uPressCard'), this.pressCard);
    gl.uniform1f(cu('uPressAmount'), this.pressAmount);
    gl.uniform2f(cu('uResolution'), this.width, this.height);
    gl.uniform1f(cu('uScale'), this.worldScale);
    gl.uniform1f(cu('uPicCount'), this.picCount);
    gl.uniform1f(cu('uTexW'), TEX_SIZE);
    gl.uniform1f(cu('uDebug'), this.debug);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.picTexture);
    gl.uniform1i(cu('uPics'), 0);
    gl.bindVertexArray(this.vao);

    // 从远到近：z 升序（眼睛距离 P-z 大的先画）
    const order: { i: number; z: number }[] = [];
    for (let i = 0; i < RING.n; i += 1) {
      const cardS = wrapS(i * STEP - this.offset);
      order.push({ i, z: project(cardS, this.bend, P).z });
    }
    order.sort((a, b) => a.z - b.z);
    for (const { i } of order) {
      gl.drawArrays(gl.TRIANGLES, i * VERTS_PER_CARD, VERTS_PER_CARD);
    }

    // ---------- 第二趟：合成到屏幕 ----------
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.compositeProgram);
    const du = (n: string) => this.uniforms.get(`comp:${n}`)!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fboTexture);
    gl.uniform1i(du('uCards'), 0);
    gl.uniform2f(du('uResolution'), this.width, this.height);
    // 玻璃带宽度按画布宽度封顶（单位是设备像素，与 uResolution 一致）：
    // 窄屏（手机）上 160px 会吃掉大半个画面，桌面（≥1100px）仍是规格默认的 160px。
    const rim = Math.min(s.rim, this.width * 0.2);
    gl.uniform1f(du('uRim'), rim * insideAmt);
    gl.uniform1f(du('uDispersion'), s.dispersion);
    gl.bindVertexArray(this.quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  private frame = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)) || 0.016;
    this.last = now;
    if (!this.visible) return;
    this.update(dt, now);
    this.render();
  };

  /* ------------------------------ 销毁 ------------------------------ */

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    const gl = this.gl;
    if (!gl) return;
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.quadVbo) gl.deleteBuffer(this.quadVbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.quadVao) gl.deleteVertexArray(this.quadVao);
    if (this.fbo) gl.deleteFramebuffer(this.fbo);
    if (this.fboTexture) gl.deleteTexture(this.fboTexture);
    if (this.picTexture) gl.deleteTexture(this.picTexture);
    if (this.cardsProgram) gl.deleteProgram(this.cardsProgram);
    if (this.compositeProgram) gl.deleteProgram(this.compositeProgram);
    this.gl = null;
  }
}
