'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';
import { useToast } from './Toast';

type UserStatus = 'pending' | 'approved' | 'rejected';

interface Row {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: 'admin' | 'user';
  status: UserStatus;
  reviewedAt?: string | null;
  createdAt: string;
  projectCount: number;
}

const STATUS_LABEL: Record<UserStatus, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
};

export function AdminActions({ users, selfId }: { users: Row[]; selfId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');

  async function call(url: string, init?: RequestInit) {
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
      setBusyId('');
    }
  }

  async function review(id: string, action: 'approve' | 'reject', username: string) {
    if (action === 'reject' && !window.confirm(`确认拒绝用户「${username}」的注册申请？`)) return;
    setBusyId(id);
    const ok = await call(`/api/admin/users/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (ok) {
      toast.success(action === 'approve' ? `已通过「${username}」的注册申请` : `已拒绝「${username}」的注册申请`);
      router.refresh();
    }
  }

  const pending = users.filter((u) => u.status === 'pending');

  // 用户名 / 邮箱搜索（大小写不敏感，本地过滤）
  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.username.toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q),
    );
  }, [users, keyword]);

  return (
    <>
      <div className="repo-panel mt-6">
        <div className="repo-panel__head">
          <h2 className="repo-panel__title">待审核用户</h2>
          <span className="file-meta">共 {pending.length} 个待处理</span>
        </div>
        {pending.length === 0 ? (
          <p className="empty-note m-5">当前没有待审核的注册申请。</p>
        ) : (
          /* .table-scroll：卡片 overflow-hidden 会裁掉超宽表格最右的「操作」列 */
          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>用户名</th>
                  <th>邮箱</th>
                  <th>注册时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((u) => (
                  <tr key={u.id}>
                    <td className="font-medium">{u.username}</td>
                    <td className="file-meta">{u.email}</td>
                    <td className="file-meta">{new Date(u.createdAt).toLocaleString('zh-CN')}</td>
                    <td>
                      <span className="flex gap-2">
                        <button
                          type="button"
                          className="btn btn--primary btn--xs"
                          disabled={busyId === u.id}
                          onClick={() => review(u.id, 'approve', u.username)}
                        >
                          {busyId === u.id && <span className="btn__spinner" aria-hidden="true" />}
                          <Icon name="check" className="w-3.5 h-3.5" /> 同意
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger btn--xs"
                          disabled={busyId === u.id}
                          onClick={() => review(u.id, 'reject', u.username)}
                        >
                          <Icon name="close" className="w-3.5 h-3.5" /> 拒绝
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="repo-panel mt-6">
        <div className="repo-panel__head">
          <h2 className="repo-panel__title">用户管理</h2>
          <span className="file-meta">
            共 {users.length} 个账号{keyword.trim() ? `，筛选出 ${filtered.length} 个` : ''}
          </span>
        </div>

        <div className="p-4 pb-0">
          <label className="field" style={{ maxWidth: 360 }}>
            <span className="field__label">搜索用户（用户名 / 邮箱）</span>
            <input
              className="input"
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="输入用户名或邮箱关键字"
            />
          </label>
        </div>

        {/* .table-scroll：卡片 overflow-hidden 会裁掉超宽表格最右的「操作」列 */}
        <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>用户名</th>
                <th>邮箱</th>
                <th>角色 / 状态</th>
                <th>项目数</th>
                <th>注册时间</th>
                <th>操作</th>
              </tr>
            </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.username}</td>
                <td className="file-meta">{u.email || '—'}</td>
                <td>
                  <span className="flex flex-wrap gap-2 items-center">
                    <span className={`badge ${u.role === 'admin' ? 'badge--admin' : 'badge--user'}`}>
                      {u.role === 'admin' ? '管理员' : '用户'}
                    </span>
                    <span
                      className={`badge ${
                        u.status === 'approved'
                          ? 'badge--user'
                          : u.status === 'pending'
                            ? 'badge--kind-video'
                            : 'badge--danger'
                      }`}
                    >
                      {STATUS_LABEL[u.status]}
                    </span>
                    {u.id === selfId && <span className="text-xs text-muted">（当前）</span>}
                  </span>
                </td>
                <td className="file-meta">{u.projectCount}</td>
                <td className="file-meta">{new Date(u.createdAt).toLocaleDateString('zh-CN')}</td>
                <td>
                  <span className="flex gap-2 flex-wrap">
                    {u.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="btn btn--primary btn--xs"
                          disabled={busyId === u.id}
                          onClick={() => review(u.id, 'approve', u.username)}
                        >
                          <Icon name="check" className="w-3.5 h-3.5" /> 同意
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger btn--xs"
                          disabled={busyId === u.id}
                          onClick={() => review(u.id, 'reject', u.username)}
                        >
                          <Icon name="close" className="w-3.5 h-3.5" /> 拒绝
                        </button>
                      </>
                    )}
                    {u.status !== 'pending' && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--xs"
                        disabled={busyId === u.id}
                        onClick={async () => {
                          setBusyId(u.id);
                          const ok = await call(`/api/admin/users/${u.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ role: u.role === 'admin' ? 'user' : 'admin' }),
                          });
                          if (ok) {
                            toast.success(
                              u.role === 'admin'
                                ? `「${u.username}」已取消管理员`
                                : `「${u.username}」已设为管理员`,
                            );
                            router.refresh();
                          }
                        }}
                      >
                        {busyId === u.id && <span className="btn__spinner" aria-hidden="true" />}
                        {u.role === 'admin' ? '取消管理员' : '设为管理员'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--danger btn--xs"
                      disabled={busyId === u.id || u.id === selfId}
                      onClick={async () => {
                        if (!window.confirm(`确认删除用户「${u.username}」？其项目也会被删除。`)) return;
                        setBusyId(u.id);
                        const ok = await call(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                        if (ok) {
                          toast.success(`已删除用户「${u.username}」`);
                          router.refresh();
                        }
                      }}
                    >
                      <Icon name="trash" className="w-3.5 h-3.5" /> 删除
                    </button>
                  </span>
                </td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="empty-note m-5">
            {keyword.trim() ? '没有匹配的用户，试试其他关键字。' : '还没有任何账号。'}
          </p>
        )}
        {error && (
          <p className="notice notice--danger m-4" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
