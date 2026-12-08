'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildLut, paletteById, ORIGINAL_RAMP_LUT } from '../lib/effects/palettes';
import { buildSampler, sourceSize, type Sampler, type Source } from '../lib/effects/sampling';
import { renderEffect, type EffectSettings } from '../lib/effects/render';
import { BUTTERFLY_H, BUTTERFLY_SRC, BUTTERFLY_W, paintButterfly } from '../lib/effects/butterfly';

interface Props {
  src?: string;
  alt: string;
  kind?: 'image' | 'video' | 'butterfly';
  settings: EffectSettings;
}

/** 素材 + 覆盖在其上的效果画布（同尺寸、同圆角） */
export function EffectStage({ src, alt, kind = 'image', settings }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<Source | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const samplerRef = useRef<Sampler | null>(null);
  const lutRef = useRef<Uint8ClampedArray | null>(null);
  const prevRef = useRef<HTMLCanvasElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const kindRef = useRef({ filter: settings.filter, palette: settings.palette });
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  /** 蝴蝶模式：素材是每帧现画的画布（灰阶），颜色由调色板查找表负责 */
  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  /** 蝴蝶模式：用户提供的蝴蝶图，加载完成后才画得上 */
  const bflyRef = useRef<HTMLImageElement | null>(null);
  const [bflyReady, setBflyReady] = useState(false);

  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const isVideo = kind === 'video';
  const isButterfly = kind === 'butterfly';

  /** 把当前画布整幅复制下来，供交叉淡入使用 */
  const copyCanvas = useCallback((src: HTMLCanvasElement) => {
    const off = document.createElement('canvas');
    off.width = src.width;
    off.height = src.height;
    const octx = off.getContext('2d');
    if (octx) octx.drawImage(src, 0, 0);
    return off;
  }, []);

  const snapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    prevRef.current = copyCanvas(canvas);
  }, [copyCanvas]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const media = mediaRef.current;
    const sampler = samplerRef.current;
    if (!canvas || !media || !sampler) return;
    const ctx = canvas.getContext('2d');
    if (!ctx || box.w < 2 || box.h < 2) return;
    // 换 filter 或 palette：交叉淡入 150ms（每帧从零重绘两层，不依赖画布残留）
    const changed =
      kindRef.current.filter !== settingsRef.current.filter ||
      kindRef.current.palette !== settingsRef.current.palette;
    kindRef.current = { filter: settingsRef.current.filter, palette: settingsRef.current.palette };
    if (changed) snapshot();
    renderEffect(ctx, box.w, box.h, settingsRef.current, sampler, media, lutRef.current);
    if (changed) {
      const prev = prevRef.current;
      const next = copyCanvas(canvas);
      const k = canvas.width / Math.max(1, box.w);
      if (fadeRef.current) cancelAnimationFrame(fadeRef.current);
      const start = performance.now();
      const step = (now: number) => {
        const c = canvasRef.current;
        const cx = c?.getContext('2d');
        if (!c || !cx) return;
        const t = Math.min(1, (now - start) / 150);
        cx.save();
        cx.setTransform(k, 0, 0, k, 0, 0);
        cx.globalAlpha = 1;
        cx.clearRect(0, 0, box.w, box.h);
        if (prev) cx.drawImage(prev, 0, 0, box.w, box.h);
        cx.globalAlpha = t;
        if (next) cx.drawImage(next, 0, 0, box.w, box.h);
        cx.restore();
        if (t < 1) fadeRef.current = requestAnimationFrame(step);
        else {
          prevRef.current = null;
          fadeRef.current = null;
        }
      };
      fadeRef.current = requestAnimationFrame(step);
    }
  }, [box.h, box.w, isButterfly, snapshot]);

  /** 采样层（素材尺寸 / box 尺寸 / 调色板变化时重建） */
  const ensureSampler = useCallback(() => {
    // 蝴蝶模式的采样器由动画循环每帧重建，这里不插手
    if (isButterfly) return;
    const media = mediaRef.current;
    if (!media || box.w < 2) return;
    const [nw, nh] = sourceSize(media);
    if (!nw || !nh) return;
    samplerRef.current = buildSampler(media, box.w, box.h, lutRef.current);
    setReady(true);
  }, [box.h, box.w, isButterfly]);

  /** 取（或建）蝴蝶画布；它同时就是效果管线的「素材」 */
  const sourceCanvas = useCallback(() => {
    if (!srcCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = BUTTERFLY_W;
      c.height = BUTTERFLY_H;
      srcCanvasRef.current = c;
    }
    return srcCanvasRef.current;
  }, []);

  /** 减弱动效：只画一帧静态；换配色时也要重画（颜色是查找表映射上去的） */
  const paintStatic = useCallback(() => {
    const off = sourceCanvas();
    paintButterfly(off, 0, bflyRef.current, true);
    samplerRef.current = buildSampler(off, box.w, box.h, lutRef.current);
    mediaRef.current = off;
    setReady(true);
    draw();
  }, [box.h, box.w, draw, sourceCanvas]);

  // 蝴蝶图：加载一次，加载完成后重画一帧
  useEffect(() => {
    if (!isButterfly) return;
    const img = new Image();
    img.onload = () => {
      bflyRef.current = img;
      setBflyReady(true);
    };
    img.src = BUTTERFLY_SRC;
    return () => {
      img.onload = null;
      bflyRef.current = null;
    };
  }, [isButterfly]);

  // 画布尺寸：devicePixelRatio 上限 1.6x，总量约 2048x2048
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || box.w < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const k = Math.min(dpr, 2048 / box.w, 2048 / box.h);
    const w = Math.max(1, Math.round(box.w * k));
    const h = Math.max(1, Math.round(box.h * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(k, 0, 0, k, 0, 0);
    draw();
  }, [box.h, box.w, draw]);

  // 尺寸监听
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setBox({ w: Math.round(r.width), h: Math.round(r.height) });
    });
    ro.observe(el);
    const r = el.getBoundingClientRect();
    setBox({ w: Math.round(r.width), h: Math.round(r.height) });
    return () => ro.disconnect();
  }, []);

  // 调色板 → LUT（蝴蝶模式的原色用站点紫色阶，见 palettes.ts）
  useEffect(() => {
    const p = paletteById(settings.palette);
    lutRef.current = p.stops ? buildLut(p.stops) : isButterfly ? ORIGINAL_RAMP_LUT : null;
    if (isButterfly) paintStatic();
    else ensureSampler();
  }, [ensureSampler, isButterfly, paintStatic, settings.palette]);

  // 蝴蝶：每帧重画素材 → 重建采样器 → 走既有的效果渲染
  useEffect(() => {
    if (!isButterfly || box.w < 2) return;
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const off = sourceCanvas();
    mediaRef.current = off;
    setReady(true);
    // 减弱动效：一帧静态就够，配色变化由上面的 effect 重画
    if (reduced) {
      paintStatic();
      return () => {
        if (mediaRef.current === off) mediaRef.current = null;
        samplerRef.current = null;
      };
    }
    let raf = 0;
    let alive = true;
    const t0 = performance.now();
    const frame = (now: number) => {
      if (!alive) return;
      // 标签页隐藏时停笔，回来再继续
      if (document.visibilityState === 'hidden') {
        raf = requestAnimationFrame(frame);
        return;
      }
      const t = (now - t0) / 1000;
      paintButterfly(off, t, bflyRef.current, false);
      samplerRef.current = buildSampler(off, box.w, box.h, lutRef.current);
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (mediaRef.current === off) mediaRef.current = null;
      samplerRef.current = null;
    };
  }, [bflyReady, box.h, box.w, draw, isButterfly, paintStatic, sourceCanvas]);

  // 设置变化后重绘（防抖 72ms）
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(draw, 72);
    return () => clearTimeout(t);
  }, [draw, ready, settings]);

  // 视频：每新帧重绘，仅在播放且可见时持续
  useEffect(() => {
    if (!isVideo || !ready) return;
    const media = mediaRef.current as HTMLVideoElement | null;
    if (!media) return;
    let raf = 0;
    let visible = true;
    const tick = () => {
      draw();
      const anyVideo = media as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      };
      if (typeof anyVideo.requestVideoFrameCallback === 'function') {
        anyVideo.requestVideoFrameCallback(tick);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visible = entries[0]?.isIntersecting ?? true;
            if (visible && !media.paused) tick();
          })
        : null;
    io?.observe(media);
    const onPlay = () => {
      if (visible) tick();
    };
    media.addEventListener('play', onPlay);
    return () => {
      media.removeEventListener('play', onPlay);
      io?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [draw, isVideo, ready]);

  useEffect(
    () => () => {
      if (fadeRef.current) cancelAnimationFrame(fadeRef.current);
    },
    [],
  );

  return (
    <div className="fx-stage" ref={wrapRef}>
      {isVideo ? (
        <video
          ref={mediaRef as React.Ref<HTMLVideoElement>}
          className="fx-stage__media"
          src={src}
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedMetadata={ensureSampler}
        />
      ) : isButterfly ? (
        /* 蝴蝶：素材是内部画布，DOM 里只有效果画布 */
        null
      ) : (
        <img
          ref={mediaRef as React.Ref<HTMLImageElement>}
          className="fx-stage__media"
          src={src}
          alt={alt}
          draggable={false}
          onLoad={ensureSampler}
        />
      )}
      <canvas ref={canvasRef} className="fx-stage__canvas" aria-hidden="true" />
    </div>
  );
}
