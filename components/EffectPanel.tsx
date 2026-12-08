'use client';

import type { EffectSettings, EffectFilter } from '../lib/effects/render';
import { FILTER_LABEL, RECOMMENDED, TONE_LABEL } from '../lib/effects/render';
import { PALETTES } from '../lib/effects/palettes';

interface Props {
  settings: EffectSettings;
  onChange: (next: EffectSettings) => void;
  /** 素材地址，用于「原色」色板的小裁切 */
  assetSrc?: string;
}

const SLIDER_ROWS: { key: 'mask' | 'strength' | 'size' | 'spacing'; label: string }[] = [
  { key: 'mask', label: '蒙版强度' },
  { key: 'strength', label: '采样强度' },
  { key: 'size', label: '尺寸' },
  { key: 'spacing', label: '间距' },
];

const FILTERS: EffectFilter[] = ['ascii', 'dither'];

export function EffectPanel({ settings, onChange, assetSrc }: Props) {
  function set(patch: Partial<EffectSettings>) {
    onChange({ ...settings, ...patch });
  }

  function reset() {
    onChange({ ...settings, ...RECOMMENDED[settings.filter] });
  }

  return (
    <div className="fx-panel">
      <div className="fx-panel__head">
        <span className="fx-panel__title">效果参数</span>
        <button type="button" className="fx-panel__reset" onClick={reset}>
          恢复推荐值
        </button>
      </div>

      <div className="fx-rows">
        {/* 蒙版强度 */}
        <div className="fx-row">
          <span className="fx-row__name">蒙版强度</span>
          <div className="fx-row__ctrl">
            <Slider
              label="蒙版强度"
              value={settings.mask}
              onChange={(v) => set({ mask: v })}
            />
          </div>
        </div>

        {/* 滤镜：ASCII / Dither */}
        <div className="fx-row">
          <span className="fx-row__name">滤镜</span>
          <div className="fx-row__ctrl">
            <div className="fx-seg" role="group" aria-label="滤镜">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={settings.filter === f ? 'fx-seg__btn is-active' : 'fx-seg__btn'}
                  aria-pressed={settings.filter === f}
                  onClick={() => set({ filter: f })}
                >
                  {FILTER_LABEL[f]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 配色 */}
        <div className="fx-row">
          <span className="fx-row__name">配色</span>
          <div className="fx-row__ctrl">
            <div className="fx-swatches" role="group" aria-label="配色">
              {PALETTES.map((p) => {
                const active = settings.palette === p.id;
                const bg = p.stops
                  ? `linear-gradient(135deg, ${p.stops[1]}, ${p.stops[2]})`
                  : assetSrc
                    ? `url(${assetSrc})`
                    : 'linear-gradient(135deg #7b5fe2, #ff7a3d)';
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={active ? 'fx-swatch is-active' : 'fx-swatch'}
                    style={{
                      backgroundImage: bg,
                      backgroundSize: p.stops ? undefined : '260% 260%',
                      backgroundPosition: p.stops ? undefined : '28% 26%',
                    }}
                    title={p.label}
                    aria-label={p.label}
                    aria-pressed={active}
                    onClick={() => set({ palette: p.id })}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* 采样倾向：仅 ASCII */}
        {settings.filter === 'ascii' && (
          <div className="fx-row">
            <span className="fx-row__name">采样倾向</span>
            <div className="fx-row__ctrl">
              <div className="fx-seg" role="group" aria-label="采样倾向">
                {(['shadows', 'highlights'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={settings.inkTone === t ? 'fx-seg__btn is-active' : 'fx-seg__btn'}
                    aria-pressed={settings.inkTone === t}
                    onClick={() => set({ inkTone: t })}
                  >
                    {TONE_LABEL[t]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 其余滑块 */}
        {SLIDER_ROWS.filter((r) => r.key !== 'mask').map((r) => (
          <div className="fx-row" key={r.key}>
            <span className="fx-row__name">{r.label}</span>
            <div className="fx-row__ctrl">
              <Slider
                label={r.label}
                value={settings[r.key]}
                onChange={(v) => set({ [r.key]: v } as Partial<EffectSettings>)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="fx-slider">
      <div className="fx-slider__track">
        <input
          className="fx-slider__input"
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          aria-label={label}
          style={{ ['--fill' as string]: `${value}%` }}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="fx-slider__snap" aria-hidden="true" />
      </div>
      <input
        className="fx-slider__num"
        type="number"
        min={0}
        max={100}
        step={1}
        value={value}
        aria-label={`${label}数值`}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.min(100, Math.max(0, Math.round(n))));
        }}
      />
      <span className="fx-slider__unit">%</span>
    </div>
  );
}
