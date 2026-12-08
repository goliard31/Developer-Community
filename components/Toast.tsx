'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

export type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastApi {
  push: (kind: ToastKind, message: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TOAST_TTL = 4000;

const KIND_META: Record<ToastKind, { icon: 'check' | 'close' | 'info'; label: string }> = {
  success: { icon: 'check', label: '成功' },
  error: { icon: 'close', label: '错误' },
  info: { icon: 'info', label: '提示' },
};

/** 全局轻提示：右上角滑入，4 秒自动消失，可手动关闭 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const text = message.trim();
      if (!text) return;
      const id = ++seq.current;
      setItems((prev) => [...prev.slice(-3), { id, kind, message: text }]);
      const timer = window.setTimeout(() => remove(id), TOAST_TTL);
      timers.current.push(timer);
    },
    [remove],
  );

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const api: ToastApi = {
    push,
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {items.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`} role="status">
            <span className="toast__icon" aria-hidden="true">
              <Icon name={KIND_META[t.kind].icon} />
            </span>
            <span className="toast__text">
              <span className="toast__kind">{KIND_META[t.kind].label}</span>
              {t.message}
            </span>
            <button
              type="button"
              className="toast__close"
              aria-label="关闭提示"
              onClick={() => remove(t.id)}
            >
              <Icon name="close" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast 必须在 ToastProvider 内使用');
  return ctx;
}
