'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { formatSize } from '@/lib/format';
import type { PublicUser } from '@/lib/db';

interface Props {
  projectId: string;
  title: string;
  description: string;
  tags: string[];
  cover?: string;
  /** 项目内可直接选作封面的图片文件（相对路径） */
  images: string[];
  /** 项目当前文件列表（用于删除单个文件） */
  files: { path: string; size: number }[];
  user: PublicUser;
}

/** 项目管理面板：封面 / 标签 / 项目信息 / 追加文件 / 删除文件（所有者或管理员可用） */
export function ProjectEditor({
  projectId,
  title,
  description,
  tags,
  cover,
  images,
  files,
  user,
}: Props) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const [draftTitle, setDraftTitle] = useState(title);
  const [draftDesc, setDraftDesc] = useState(description);
  const [tagDraft, setTagDraft] = useState('');

  const [appendFiles, setAppendFiles] = useState<File[]>([]);
  const [appendPaths, setAppendPaths] = useState<string[]>([]);
  const [appendNote, setAppendNote] = useState('');
  const [appendProgress, setAppendProgress] = useState(0);
  const [removing, setRemoving] = useState('');
  const [removeNote, setRemoveNote] = useState('');
  const coverRef = useRef<HTMLInputElement>(null);
  const appendFileRef = useRef<HTMLInputElement>(null);
  const appendFolderRef = useRef<HTMLInputElement>(null);

  const isAdmin = user.role === 'admin';
  const coverSrc = cover ? `/api/files/${projectId}/${cover}` : '';
  const appendTotal = useMemo(
    () => appendFiles.reduce((s, f) => s + f.size, 0),
    [appendFiles],
  );

  async function call(
    url: string,
    init?: RequestInit,
  ): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(url, init);
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        const msg = String(data.error ?? `操作失败（HTTP ${res.status}）`);
        setError(msg);
        toast.error(msg);
        return { ok: false, data };
      }
      return { ok: true, data };
    } catch {
      setError('网络错误，请重试');
      toast.error('网络错误，请重试');
      return { ok: false, data: {} };
    } finally {
      setBusy(false);
    }
  }

  function flash(message: string) {
    setOk(message);
    toast.success(message);
    router.refresh();
  }

  async function uploadCover(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set('cover', file);
    const res = await call(`/api/projects/${projectId}/cover`, { method: 'POST', body: form });
    if (res.ok) flash('封面已更新');
  }

  async function pickCover(rel: string) {
    const res = await call(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cover: rel }),
    });
    if (res.ok) flash('封面已更新');
  }

  async function clearCover() {
    const res = await call(`/api/projects/${projectId}/cover`, { method: 'DELETE' });
    if (res.ok) flash('已恢复默认封面');
  }

  async function setTags(next: string[]) {
    const res = await call(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags: next }),
    });
    if (res.ok) flash(next.length ? `标签已更新：${next.join('、')}` : '已清空标签');
  }

  function addTag() {
    const value = tagDraft.trim().slice(0, 20);
    if (!value) return;
    if (tags.includes(value)) {
      setError('标签已存在');
      return;
    }
    if (tags.length >= 8) {
      setError('最多 8 个标签');
      return;
    }
    setTagDraft('');
    setError('');
    void setTags([...tags, value]);
  }

  async function saveInfo() {
    const res = await call(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: draftTitle.trim(),
        description: draftDesc.trim(),
      }),
    });
    if (res.ok) flash('项目信息已保存');
  }

  function pickAppend(selected: FileList | null, useRelative: boolean) {
    if (!selected || selected.length === 0) return;
    const list = Array.from(selected);
    setAppendFiles((prev) => [...prev, ...list]);
    setAppendPaths((prev) => [
      ...prev,
      ...list.map((f) => {
        const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
        return useRelative && rel ? rel : f.name;
      }),
    ]);
  }

  /** XHR 追加文件，带真实进度条 */
  function uploadWithProgress(url: string, form: FormData): Promise<Response> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) setAppendProgress(Math.round((ev.loaded / ev.total) * 100));
      };
      xhr.onload = () => {
        resolve(
          new Response(xhr.responseText ?? '', {
            status: xhr.status,
            statusText: xhr.statusText,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      };
      xhr.onerror = () => reject(new Error('网络错误'));
      xhr.send(form);
    });
  }

  async function submitAppend(e: React.FormEvent) {
    e.preventDefault();
    if (appendFiles.length === 0) {
      setError('请先选择要追加的文件');
      return;
    }
    setAppendProgress(0);
    const form = new FormData();
    appendFiles.forEach((f) => form.append('files', f));
    form.set('paths', JSON.stringify(appendPaths));
    let res: { ok: boolean; data: Record<string, unknown> };
    try {
      const response = await uploadWithProgress(`/api/projects/${projectId}`, form);
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      res = {
        ok: response.ok,
        data: response.ok ? data : { error: data.error ?? `操作失败（HTTP ${response.status}）` },
      };
    } catch {
      setError('网络错误，请重试');
      toast.error('网络错误，请重试');
      setAppendProgress(0);
      return;
    }
    setAppendProgress(0);
    if (!res.ok) {
      const msg = String(res.data.error ?? '追加失败');
      setError(msg);
      toast.error(msg);
      return;
    }
    {
      const skipped = Array.isArray(res.data.skipped) ? (res.data.skipped as string[]) : [];
      setAppendFiles([]);
      setAppendPaths([]);
      setAppendNote(
        skipped.length > 0
          ? `已追加 ${res.data.added ?? 0} 个文件；跳过 ${skipped.length} 个：${skipped.join('；')}`
          : `已追加 ${res.data.added ?? 0} 个文件`,
      );
      flash('追加完成');
    }
  }

  /** 删除项目中的单个文件（owner 或 admin），删完刷新页面数据 */
  async function removeFile(rel: string) {
    if (removing) return;
    if (typeof window !== 'undefined' && !window.confirm(`确定删除文件「${rel}」？删除后不可恢复。`)) return;
    setRemoving(rel);
    setRemoveNote('');
    const res = await call(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: rel }),
    });
    setRemoving('');
    if (res.ok) {
      setRemoveNote(`已删除 ${rel}`);
      flash('文件已删除');
    }
  }

  return (
    <div className="editor">
      <div className="editor__bar">
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          aria-expanded={open}
          onClick={() => {
            setOpen((v) => !v);
            setError('');
            setOk('');
            setAppendNote('');
            setRemoveNote('');
          }}
        >
          <Icon name="shield" className="w-4 h-4" /> {open ? '收起管理面板' : '管理此项目'}
        </button>
        <span className="file-meta">
          封面 · 标签 · 项目信息 · 追加文件 · 删除文件（{isAdmin ? '管理员' : '项目所有者'}）
        </span>
      </div>

      {open && (
        <div className="editor__body">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {ok && <p className="form-ok">{ok}</p>}
          {appendNote && <p className="form-note">{appendNote}</p>}
          {removeNote && <p className="form-note">{removeNote}</p>}

          <div className="editor__grid">
            {/* ---------- 封面 ---------- */}
            <section className="editor__block">
              <h3 className="editor__title">项目封面</h3>
              <div className="cover-picker">
                <div className="cover-picker__preview">
                  {coverSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverSrc} alt="当前项目封面" />
                  ) : (
                    <span className="cover-empty">未设置封面</span>
                  )}
                </div>
                <div className="cover-picker__actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    disabled={busy}
                    onClick={() => coverRef.current?.click()}
                  >
                    <Icon name="upload" className="w-4 h-4" /> 上传新封面
                  </button>
                  <input
                    ref={coverRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void uploadCover(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  {cover && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy}
                      onClick={() => void clearCover()}
                    >
                      清除封面
                    </button>
                  )}
                </div>
              </div>
              {images.length > 0 && (
                <div className="field">
                  <span className="field__label">或选用项目内已有图片</span>
                  <div className="cover-options">
                    {images.map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        className={`cover-option${cover === rel ? ' cover-option--active' : ''}`}
                        disabled={busy}
                        onClick={() => void pickCover(rel)}
                        title={rel}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/files/${projectId}/${rel}`} alt={rel} loading="lazy" />
                        <span>{rel.split('/').pop()}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* ---------- 标签 ---------- */}
            <section className="editor__block">
              <h3 className="editor__title">标签（最多 8 个）</h3>
              <div className="chips">
                {tags.length === 0 && <span className="file-meta">还没有标签</span>}
                {tags.map((t) => (
                  <span key={t} className="chip">
                    {t}
                    <button
                      type="button"
                      className="chip__remove"
                      aria-label={`删除标签 ${t}`}
                      disabled={busy}
                      onClick={() => void setTags(tags.filter((x) => x !== t))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="chips__add">
                <input
                  className="input"
                  value={tagDraft}
                  maxLength={20}
                  placeholder="输入标签后点击添加"
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={addTag}>
                  <Icon name="plus" className="w-4 h-4" /> 添加
                </button>
              </div>
            </section>

            {/* ---------- 项目信息 ---------- */}
            <section className="editor__block">
              <h3 className="editor__title">标题与简介</h3>
              <label className="field">
                <span className="field__label">项目标题</span>
                <input
                  className="input"
                  value={draftTitle}
                  minLength={2}
                  maxLength={60}
                  onChange={(e) => setDraftTitle(e.target.value)}
                />
              </label>
              <label className="field mt-3">
                <span className="field__label">项目简介</span>
                <textarea
                  className="input"
                  rows={4}
                  maxLength={2000}
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn--primary btn--sm mt-3"
                disabled={busy}
                onClick={() => void saveInfo()}
              >
                {busy && <span className="btn__spinner" aria-hidden="true" />} 保存项目信息
              </button>
            </section>

            {/* ---------- 追加文件 ---------- */}
            <section className="editor__block">
              <h3 className="editor__title">追加文件</h3>
              <form className="flex flex-col gap-3" onSubmit={submitAppend}>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => appendFileRef.current?.click()}
                  >
                    <Icon name="file" className="w-4 h-4" /> 选择文件
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => appendFolderRef.current?.click()}
                  >
                    <Icon name="folder" className="w-4 h-4" /> 选择文件夹
                  </button>
                </div>
                <input
                  ref={appendFileRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    pickAppend(e.target.files, false);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={appendFolderRef}
                  type="file"
                  multiple
                  className="hidden"
                  // @ts-expect-error 非标准属性，浏览器用于文件夹上传
                  webkitdirectory=""
                  onChange={(e) => {
                    pickAppend(e.target.files, true);
                    e.target.value = '';
                  }}
                />
                {appendFiles.length > 0 && (
                  <ul className="append-list">
                    {appendFiles.map((f, i) => (
                      <li key={`${appendPaths[i]}-${i}`}>
                        <span className="file-name">
                          <Icon name="file" className="w-4 h-4" /> {appendPaths[i] ?? f.name}
                        </span>
                        <span className="file-meta">{formatSize(f.size)}</span>
                        <button
                          type="button"
                          className="chip__remove"
                          aria-label="移除"
                          onClick={() => {
                            setAppendFiles((prev) => prev.filter((_, idx) => idx !== i));
                            setAppendPaths((prev) => prev.filter((_, idx) => idx !== i));
                          }}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {appendFiles.length > 0 && (
                  <p className="form-note">共 {appendFiles.length} 个文件 · {formatSize(appendTotal)}</p>
                )}
                {busy && (
                  <div aria-live="polite">
                    <div className="progress">
                      <div className="progress__bar" style={{ width: `${appendProgress}%` }} />
                    </div>
                    <span className="progress__label">
                      {appendProgress < 100 ? `上传中 ${appendProgress}%` : '服务器处理中…'}
                    </span>
                  </div>
                )}
                <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                  {busy && <span className="btn__spinner" aria-hidden="true" />}
                  <Icon name="upload" className="w-4 h-4" /> 追加到项目
                </button>
              </form>
            </section>

            {/* ---------- 删除文件 ---------- */}
            <section className="editor__block">
              <h3 className="editor__title">项目文件（删除）</h3>
              {files.length === 0 ? (
                <p className="file-meta">该项目还没有文件。</p>
              ) : (
                <ul className="append-list">
                  {files.map((f) => (
                    <li key={f.path}>
                      <span className="file-name">
                        <Icon name="file" className="w-4 h-4" /> {f.path}
                      </span>
                      <span className="file-meta">{formatSize(f.size)}</span>
                      <button
                        type="button"
                        className="chip__remove"
                        aria-label={`删除文件 ${f.path}`}
                        disabled={busy || removing === f.path}
                        onClick={() => void removeFile(f.path)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="form-note">删除后文件会从磁盘上一并移除，且不可恢复。</p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
