'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { EffectStage } from './EffectStage';
import { EffectPanel } from './EffectPanel';
import ColorBends from './ColorBends';
import { RECOMMENDED, type EffectFilter, type EffectSettings, type EffectValues } from '../lib/effects/render';

/** 登录 / 注册共用表单 */
export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const toast = useToast();
  const isLogin = mode === 'login';
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState<{ field: string; message: string } | null>(null);
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  /** 参数面板默认收起：首屏只看得到「图 + 一句文案 + 表单」，点卡片上的「调整效果」才展开 */
  const [panelOpen, setPanelOpen] = useState(false);

  // ASCII / Dither 效果：每个 filter 各存一套值，切 filter 时带回它自己那套
  const [filter, setFilter] = useState<EffectFilter>('ascii');
  const [values, setValues] = useState<Record<EffectFilter, EffectValues>>({
    ascii: { ...RECOMMENDED.ascii },
    dither: { ...RECOMMENDED.dither },
  });
  const settings: EffectSettings = { filter, ...values[filter] };

  function onEffectChange(next: EffectSettings) {
    if (next.filter !== filter) {
      setFilter(next.filter);
      return;
    }
    const { mask, palette, inkTone, strength, size, spacing } = next;
    setValues((v) => ({ ...v, [filter]: { mask, palette, inkTone, strength, size, spacing } }));
  }

  /** 卡片左上角的「重置」：两个滤镜一起回到推荐值 */
  function resetEffect() {
    setValues({ ascii: { ...RECOMMENDED.ascii }, dither: { ...RECOMMENDED.dither } });
    toast.success('效果参数已重置');
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFieldError(null);
    setDone('');
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isLogin ? { username, password } : { username, displayName, email, password },
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409 && (data.field === 'email' || data.field === 'username')) {
          setFieldError({ field: data.field, message: data.error ?? '已被使用' });
        } else {
          setError(data.error ?? `操作失败（HTTP ${res.status}）`);
        }
        return;
      }
      // 注册不再自动登录：需管理员审核通过
      if (!isLogin) {
        const msg = data.message ?? '注册成功，请等待管理员审核通过后再登录。';
        setDone(msg);
        toast.success(msg);
        return;
      }
      toast.success(`欢迎回来，${data.user?.displayName ?? username}`);
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('网络错误，请重试');
      toast.error('网络错误，请重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section fx-page">
      {/* 首屏背景：React Bits ColorBends（MIT 许可，见 components/ColorBends.tsx 与
          components/color-bends.css），three.js WebGL 着色器流体色带。
          透明画布叠在 .fx-page 的 --fx-page-bg 纯色兜底之上；WebGL 不可用或渲染失败时
          组件不挂画布，页面保留下方那层浅紫纯色。 */}
      <ColorBends
        className="fx-page__bends"
        colors={['#c4b5fd', '#8b5cf6', '#4c1d95']}
        rotation={90}
        speed={0.2}
        scale={1}
        frequency={1}
        warpStrength={1}
        mouseInfluence={1}
        noise={0.15}
        parallax={0.5}
        iterations={1}
        intensity={1.5}
        bandWidth={6}
        transparent
        pointerTarget="window"
      />

      <div className="shell-inner fx-auth">
        {/* 一个框：左边点阵蝴蝶、右边表单，中间一条分隔线 */}
        <div className="fx-shell">
          <div className="fx-shell__media">
            <EffectStage kind="butterfly" alt="点阵蝴蝶" settings={settings} />

            <button type="button" className="fx-card__reset" onClick={resetEffect}>
              <Icon name="reset" className="w-3.5 h-3.5" />
              重置
            </button>

            <button
              type="button"
              className="fx-card__tune"
              aria-expanded={panelOpen}
              onClick={() => setPanelOpen((v) => !v)}
            >
              <Icon name="sliders" className="w-3.5 h-3.5" />
              {panelOpen ? '收起参数' : '调整效果'}
            </button>

            <div className="fx-card__quote">
              <p>
                一个社区，
                <br />
                <em>任何可能。</em>
              </p>
            </div>
          </div>

          {/* 右半边：登录 / 注册表单 */}
          <div className="fx-shell__form">
            <h1 className="fx-form__title">{isLogin ? '欢迎回来' : '注册账号'}</h1>
          <p className="fx-form__sub">
            {isLogin
              ? '登录后即可上传自己的项目，在网页里查看代码、图文与视频。'
              : '注册后需要管理员审核通过才能登录，请填写真实可用的邮箱。'}
          </p>

          <form className="fx-form__body" onSubmit={onSubmit}>
            {/* 字段区：固定最小高度 + 内部竖直居中，登录与注册因此按钮同高 */}
            <div className="fx-form__fields">
            <label className="field">
              <span className="field__label">用户名</span>
              <input
                className={fieldError?.field === 'username' ? 'input input--error' : 'input'}
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_\-]+"
                placeholder="3–20 位字母、数字、下划线或连字符"
              />
              {fieldError?.field === 'username' && (
                <span className="field__error" role="alert">
                  {fieldError.message}
                </span>
              )}
            </label>

            {!isLogin && (
              <label className="field">
                <span className="field__label">邮箱</span>
                <input
                  className={fieldError?.field === 'email' ? 'input input--error' : 'input'}
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  maxLength={100}
                  placeholder="name@example.com"
                />
                {fieldError?.field === 'email' && (
                  <span className="field__error" role="alert">
                    {fieldError.message}
                  </span>
                )}
              </label>
            )}

            {!isLogin && (
              <label className="field">
                <span className="field__label">昵称</span>
                <input
                  className="input"
                  name="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={30}
                  placeholder="选填，默认使用用户名"
                />
              </label>
            )}

            {/* 密码：右侧一个显隐切换，避免手机上输错 */}
            <div className="fx-passwrap">
              <label className="field">
                <span className="field__label">密码</span>
                <input
                  className="input"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  placeholder="至少 6 位"
                />
              </label>
              <button
                type="button"
                className="fx-passwrap__eye"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? '隐藏密码' : '显示密码'}
                aria-pressed={showPwd}
              >
                <Icon name={showPwd ? 'eyeOff' : 'eye'} className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {done && (
              <p className="form-note" role="status" style={{ color: 'var(--primary, #7b5fe2)' }}>
                <Icon name="check" className="w-4 h-4 inline-block align-text-bottom" /> {done}
                {!isLogin && (
                  <>
                    <Link href="/login" className="text-link ml-1">
                      去登录
                    </Link>
                  </>
                )}
              </p>
            )}

            </div>

            <button type="submit" className="btn btn--primary btn--sm mt-6 w-full" disabled={busy}>
              {busy ? (
                <span className="btn__spinner" aria-hidden="true" />
              ) : (
                <Icon name={isLogin ? 'user' : 'check'} className="w-4 h-4" />
              )}
              {busy ? '提交中…' : isLogin ? '登录' : '注册'}
            </button>
          </form>

          <p className="fx-form__foot">
            {isLogin ? '还没有账号？' : '已有账号？'}
            <Link href={isLogin ? '/register' : '/login'} className="text-link ml-1 font-bold">
              {isLogin ? '去注册' : '去登录'}
            </Link>
          </p>
        </div>
        </div>

        {/* 参数面板：默认收起，展开时与整框同宽对齐 */}
        {panelOpen && <EffectPanel settings={settings} onChange={onEffectChange} />}
      </div>
    </section>
  );
}
