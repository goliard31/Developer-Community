'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';
import { HoldButton } from './HoldButton';
import { useToast } from './Toast';
import type { PublicUser } from '@/lib/db';

interface Props {
  projectId: string;
  title: string;
  pinned: boolean;
  user: PublicUser;
}

/** 项目操作：管理员可置顶/取消置顶；项目所有者或管理员可删除 */
export function ProjectActions({ projectId, title, pinned, user }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** 长按按钮的完成态文案：请求期间显示「删除中…」 */
  const [doneLabel, setDoneLabel] = useState('已删除');
  /** 删除失败时递增 key 让 HoldButton 重新挂载，回到可再次长按的空闲态 */
  const [holdKey, setHoldKey] = useState(0);

  const isAdmin = user.role === 'admin';

  async function call(url: string, init?: RequestInit) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(url, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error ?? `操作失败（HTTP ${res.status}）`;
        setError(msg);
        toast.error(msg);
        return false;
      }
      return true;
    } catch {
      setError('网络错误，请重试');
      toast.error('网络错误，请重试');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isAdmin && (
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          disabled={busy}
          onClick={async () => {
            const ok = await call(`/api/projects/${projectId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pinned: !pinned }),
            });
            if (ok) {
              toast.success(pinned ? `已取消置顶「${title}」` : `已置顶「${title}」`);
              router.refresh();
            }
          }}
        >
          <Icon name="pin" className="w-4 h-4" /> {pinned ? '取消置顶' : '置顶项目'}
        </button>
      )}
      <a className="btn btn--ghost btn--sm" href={`/upload?project=${projectId}`}>
        <Icon name="plus" className="w-4 h-4" /> 追加文件
      </a>
      {/* 删除是不可恢复操作，改用长按确认：按住 1.6 秒填满即删除，误点只会回弹 */}
      <HoldButton
        key={holdKey}
        size="sm"
        radius={8}
        holdTime={1600}
        backgroundColor="rgba(255,255,255,0.92)"
        fillColor="#d5342a"
        textColor="#d5342a"
        fillTextColor="#ffffff"
        wave
        waveAmplitude={5}
        glow
        resetAfter={0}
        disabled={busy}
        icon={<Icon name="trash" />}
        doneIcon={<Icon name="check" />}
        doneLabel={doneLabel}
        onHold={async () => {
          setDoneLabel('删除中…');
          const ok = await call(`/api/projects/${projectId}`, { method: 'DELETE' });
          if (ok) {
            toast.success(`已删除项目「${title}」`);
            router.push('/');
            return;
          }
          // 失败：先显示「删除失败」，1.2 秒后重新挂载回到可再次长按的空闲态
          setDoneLabel('删除失败');
          window.setTimeout(() => {
            setDoneLabel('已删除');
            setHoldKey((k) => k + 1);
          }, 1200);
        }}
      >
        按住删除
      </HoldButton>
      {error && (
        <span className="notice notice--danger" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
