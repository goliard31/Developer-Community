'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from './Toast';

/** 项目文件表格里的删除按钮（仅所有者或管理员渲染），点击后删除磁盘与数据库中的文件 */
export function DeleteFileButton({ projectId, path }: { projectId: string; path: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onDelete() {
    if (busy) return;
    if (typeof window !== 'undefined' && !window.confirm(`确定删除文件「${path}」？删除后不可恢复。`)) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/files`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? `删除失败（HTTP ${res.status}）`);
        return;
      }
      toast.success(`已删除文件「${path}」`);
      router.refresh();
    } catch {
      toast.error('网络错误，请重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="file-name file-name--danger"
      disabled={busy}
      onClick={() => void onDelete()}
    >
      {busy ? '删除中' : '删除'}
    </button>
  );
}
