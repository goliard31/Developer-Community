'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RingEngine, type RingSettings, type RingView } from '@/lib/ring/engine';
import { PALETTES } from '@/lib/ring/shaders';

export interface RingItem {
  id: string;
  title: string;
  href?: string;
}

interface Row {
  key: keyof RingSettings;
  label: string;
  min: number;
  max: number;
  unit: string;
}

/** 规格 section 8 的默认值与取值范围。 */
const DEFAULTS: RingSettings = {
  perspectiveIn: 860,
  perspectiveOut: 1500,
  rim: 160,
  dispersion: 25,
  blur: 14,
  fade: 50,
  corner: 32,
  flow: 20,
};

const ROWS: Record<RingView, Row[]> = {
  inside: [
    { key: 'perspectiveIn', label: 'Perspective', min: 600, max: 1400, unit: 'px' },
    { key: 'rim', label: 'Glass rim', min: 0, max: 240, unit: 'px' },
    { key: 'dispersion', label: 'Dispersion', min: 0, max: 60, unit: '%' },
    { key: 'flow', label: 'Flow', min: 0, max: 60, unit: '%' },
    { key: 'corner', label: 'Corner', min: 0, max: 60, unit: 'px' },
  ],
  outside: [
    { key: 'perspectiveOut', label: 'Perspective', min: 900, max: 2400, unit: 'px' },
    { key: 'blur', label: 'Depth blur', min: 0, max: 30, unit: 'px' },
    { key: 'fade', label: 'Far fade', min: 0, max: 100, unit: '%' },
    { key: 'flow', label: 'Flow', min: 0, max: 60, unit: '%' },
    { key: 'corner', label: 'Corner', min: 0, max: 60, unit: 'px' },
  ],
};

function usePrefersReducedMotion(): boolean {
  return useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);
}

export function RingCards({ items, pictures }: { items: RingItem[]; pictures: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RingEngine | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const router = useRouter();
  const reduced = usePrefersReducedMotion();

  const [view, setView] = useState<RingView>('inside');
  const [settings, setSettings] = useState<RingSettings>(DEFAULTS);
  const [panelOpen, setPanelOpen] = useState(false);
  const [front, setFront] = useState(0);
  const [unsupported, setUnsupported] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  /* ------------------------------ 引擎生命周期 ------------------------------ */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: RingEngine;
    try {
      engine = new RingEngine(
        canvas,
        pictures,
        settingsRef.current,
        {
          onTap: (card, wasFront) => {
            const list = itemsRef.current;
            const item = list.length > 0 ? list[card % list.length] : undefined;
            if (wasFront && item?.href) {
              router.push(item.href);
            } else {
              engine.bringToFront(card);
            }
          },
          onFrontChange: setFront,
        },
        reduced,
      );
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[RingCards] WebGL2 初始化失败', err);
      setUnsupported(true);
      return;
    }
    engineRef.current = engine;

    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(canvas);

    // 进入视口播放一次性扫入；离开视口暂停渲染
    const enter = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          engine.playIntro();
          enter.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    enter.observe(canvas);
    const pause = new IntersectionObserver(
      (entries) => engine.setVisible(entries.some((e) => e.isIntersecting)),
      { threshold: 0 },
    );
    pause.observe(canvas);

    // 环形卡片进入视口时，把「返回顶部」按钮抬到工具条上方：
    // 否则它（fixed bottom-6 right-6）会遮住工具条右端的「参数」按钮，点不动
    const lift = new IntersectionObserver(
      (entries) => {
        const on = entries.some((e) => e.isIntersecting);
        document.body.classList.toggle('ring-hero-visible', on);
      },
      { threshold: 0 },
    );
    lift.observe(canvas);

    return () => {
      ro.disconnect();
      enter.disconnect();
      pause.disconnect();
      lift.disconnect();
      document.body.classList.remove('ring-hero-visible');
      engine.dispose();
      engineRef.current = null;
    };
  }, [pictures, reduced, router]);

  useEffect(() => {
    engineRef.current?.setSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setView(view);
  }, [view]);

  /* ------------------------------ 交互 ------------------------------ */

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 忽略 */
    }
    engine.onPointerDown(e.clientX, e.clientY, e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.onPointerMove(e.clientX);
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.onPointerUp(e.clientX);
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      engine.step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      engine.step(1);
    }
  }, []);

  const change = useCallback((key: keyof RingSettings, value: number) => {
    engineRef.current?.stopIntro();
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const reset = useCallback(() => {
    engineRef.current?.stopIntro();
    setSettings(DEFAULTS);
  }, []);

  /* ------------------------------ 降级 ------------------------------ */

  if (unsupported) {
    return (
      <div className="ring ring--fallback ring--hero">
        <p className="ring__note">
          当前浏览器不支持 WebGL2，已降级为静态卡片列表。环形效果需要支持 WebGL2 的浏览器。
        </p>
        <div className="ring__fallback-grid">
          {items.map((it, i) => (
            <a
              key={it.id}
              href={it.href ?? '#'}
              className="ring__fallback-card"
              style={{
                background: `linear-gradient(155deg, ${PALETTES[i % PALETTES.length][0]}, ${
                  PALETTES[i % PALETTES.length][1]
                } 52%, ${PALETTES[i % PALETTES.length][3]})`,
              }}
            >
              <span className="ring__fallback-title">{it.title}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  const frontItem = items.length > 0 ? items[front % items.length] : undefined;
  const rows = ROWS[view];

  return (
    <div className="ring ring--hero">
      <div className="ring__stage">
        <canvas
          ref={canvasRef}
          className="ring__canvas"
          tabIndex={0}
          aria-label="项目环形卡片：左右拖动或按方向键切换，点按卡片将其带到正面"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => engineRef.current?.cancelPointer()}
          onKeyDown={onKeyDown}
        />
        {frontItem?.href ? (
          <p className="ring__front">
            当前卡片：
            <a href={frontItem.href}>{frontItem.title}</a>
            <span className="ring__front-hint">（再次点按可进入）</span>
          </p>
        ) : null}
      </div>

      <div className="ring__bar">
        <div className="ring__seg" role="group" aria-label="视图切换">
          <button
            type="button"
            className={`ring__seg-btn${view === 'inside' ? ' is-active' : ''}`}
            aria-pressed={view === 'inside'}
            onClick={() => setView('inside')}
          >
            Inside
          </button>
          <button
            type="button"
            className={`ring__seg-btn${view === 'outside' ? ' is-active' : ''}`}
            aria-pressed={view === 'outside'}
            onClick={() => setView('outside')}
          >
            Outside
          </button>
        </div>

        <p className="ring__hint">拖动切换 · 点按卡片置中 · 再次点按进入项目 · ← → 方向键</p>

        <button
          type="button"
          className={`ring__gear${panelOpen ? ' is-open' : ''}`}
          aria-expanded={panelOpen}
          aria-controls="ring-panel"
          title="调节环形参数"
          onClick={() => setPanelOpen((v) => !v)}
        >
          <span aria-hidden="true">参数</span>
        </button>
      </div>

      {panelOpen ? (
        <div className="ring__panel" id="ring-panel">
          <div className="ring__panel-head">
            <span className="ring__panel-title">
              {view === 'inside' ? 'Inside 参数' : 'Outside 参数'}
            </span>
            <button type="button" className="ring__reset" onClick={reset}>
              重置为默认值
            </button>
          </div>
          {rows.map((row) => {
            const value = settings[row.key];
            const pct = ((value - row.min) / (row.max - row.min)) * 100;
            return (
              <div className="ring__row" key={row.key}>
                <span className="ring__row-name">{row.label}</span>
                <input
                  className="ring__slider"
                  type="range"
                  min={row.min}
                  max={row.max}
                  step={1}
                  value={value}
                  aria-label={row.label}
                  style={{ ['--fill' as string]: `${pct}%` }}
                  onChange={(e) => change(row.key, Number(e.target.value))}
                />
                <input
                  className="ring__num"
                  type="number"
                  min={row.min}
                  max={row.max}
                  step={1}
                  value={value}
                  aria-label={`${row.label}数值`}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) {
                      change(row.key, Math.min(row.max, Math.max(row.min, Math.round(n))));
                    }
                  }}
                />
                <span className="ring__unit">{row.unit}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
