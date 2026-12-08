'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';

export interface BatchFile {
  path: string;
  size: number;
  kind?: string;
}

/** 整包下载默认排除视频（讲解视频体积大，打包与下载都慢）；勾选下载不受限制 */
const videoCount = (files: BatchFile[]) => files.filter((f) => f.kind === 'video').length;

/**
 * 批量下载：勾选文件表中的复选框后，底部出现操作条，可打包为 ZIP 下载。
 * 复选框是服务端渲染的普通 input（带 data-batch-checkbox / data-batch-all），
 * 这里用事件委托监听，避免把整张文件表改成客户端组件。
 */
export function BatchDownload({ projectId, files }: { projectId: string; files: BatchFile[] }) {
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  // 文件表变化（新增/删除文件）后，清理已不存在的选择
  useEffect(() => {
    setSelected((prev) => (prev.length === 0 ? prev : prev.filter((p) => files.some((f) => f.path === p))));
  }, [files]);

  // 有选中时给 body 加标记，让返回顶部按钮避让批量操作条
  useEffect(() => {
    document.body.classList.toggle('batch-active', selected.length > 0);
    return () => document.body.classList.remove('batch-active');
  }, [selected]);

  useEffect(() => {
    const onChange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (!(target instanceof HTMLInputElement)) return;
      if (target.dataset.batchCheckbox === undefined) return;
      const path = target.dataset.path ?? '';
      setSelected((prev) =>
        target.checked ? (prev.includes(path) ? prev : [...prev, path]) : prev.filter((p) => p !== path),
      );
    };
    document.addEventListener('change', onChange);
    return () => document.removeEventListener('change', onChange);
  }, []);

  /** 「全选」由 React 直接控制（受控组件必须有 onChange） */
  const toggleAll = (checked: boolean) => {
    document.querySelectorAll<HTMLInputElement>('input[data-batch-checkbox]').forEach((b) => {
      b.checked = checked;
    });
    setSelected(checked ? files.map((f) => f.path) : []);
  };

  const clear = () => {
    document.querySelectorAll<HTMLInputElement>('input[data-batch-checkbox]').forEach((b) => {
      b.checked = false;
    });
    setSelected([]);
  };

  const totalSize = files
    .filter((f) => selected.includes(f.path))
    .reduce((s, f) => s + f.size, 0);

  const download = async (paths: string[]) => {
    if (paths.length === 0) {
      toast.error('请先勾选要下载的文件');
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const res = await fetch(`/api/projects/${projectId}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: paths }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error ?? `打包失败（${res.status}）`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectId}-${paths.length}files.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      // 整包下载时服务端会排除视频，用响应头告知排除了几个、多少字节
      const skipped = Number(res.headers.get('X-Excluded-Videos') ?? '0');
      const skippedBytes = Number(res.headers.get('X-Excluded-Bytes') ?? '0');
      const skippedText =
        skipped > 0 ? `，已排除 ${skipped} 个视频（${(skippedBytes / 1048576).toFixed(1)} MB）` : '';
      toast.success(
        `已开始下载 ${paths.length} 个文件${skippedText}（${(blob.size / 1024).toFixed(0)} KB）`,
      );
    } catch {
      toast.error('下载失败，请稍后重试');
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const allChecked = selected.length > 0 && selected.length === files.length;
  const videos = videoCount(files);

  return (
    <>
      <span className="flex items-center gap-2 flex-wrap">
        <label className="file-name cursor-pointer select-none flex items-center gap-2">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={(e) => toggleAll(e.target.checked)}
            aria-label="全选文件"
            className="accent-primary w-4 h-4"
          />
          全选
        </label>
        <button
          type="button"
          className="btn btn--secondary btn--xs"
          disabled={busy}
          title={videos > 0 ? '整包下载不含视频文件，需要视频请在下方单独勾选' : '打包下载项目内全部文件'}
          onClick={() => download(files.map((f) => f.path))}
        >
          {busy ? <span className="btn__spinner" aria-hidden /> : <Icon name="download" className="w-3.5 h-3.5" />}
          下载整个项目
        </button>
        {videos > 0 && (
          <span className="field__hint">不含 {videos} 个视频文件</span>
        )}
      </span>

      {selected.length > 0 && (
        <div className="batch-bar" role="region" aria-label="批量下载操作条">
          <span className="batch-bar__info">
            已选 <strong>{selected.length}</strong> 个文件 ·{' '}
            {(totalSize / 1024).toFixed(0)} KB
          </span>
          <span className="batch-bar__actions">
            <button type="button" className="btn btn--ghost btn--xs" onClick={clear} disabled={busy}>
              取消选择
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={busy}
              onClick={() => download(selected)}
            >
              {busy && <span className="btn__spinner" aria-hidden />}
              {busy ? '打包中…' : '打包下载 ZIP'}
            </button>
          </span>
        </div>
      )}
      {busy && (
        <div className="progress" aria-hidden>
          <div className="progress__bar" style={{ width: `${progress}%` }} />
        </div>
      )}
    </>
  );
}
