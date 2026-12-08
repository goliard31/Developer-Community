'use client';

import { useRouter } from 'next/navigation';
import { Icon } from './Icon';
import { useCallback, useState } from 'react';
import { useToast } from './Toast';

/** 退出登录的完整流程：请求接口 → toast → 回首页并刷新服务端组件 */
export function useLogout() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const logout = useCallback(async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      toast.info('已退出登录');
      router.push('/');
      router.refresh();
    } catch {
      toast.error('退出失败，请重试');
    } finally {
      setBusy(false);
    }
  }, [router, toast]);

  return { busy, logout };
}

export function LogoutButton({ className = 'btn btn--ghost btn--sm' }: { className?: string }) {
  const { busy, logout } = useLogout();

  return (
    <button type="button" className={className} disabled={busy} onClick={logout}>
      {busy && <span className="btn__spinner" aria-hidden="true" />}
      <Icon name="logout" className="w-4 h-4" /> {busy ? '退出中…' : '退出登录'}
    </button>
  );
}
