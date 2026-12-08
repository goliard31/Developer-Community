import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { readDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 管理员查看用户列表。
 * 查询参数：
 *  - q：按用户名或邮箱模糊搜索（大小写不敏感）
 *  - status：pending / approved / rejected，筛选审核状态；不传则全部
 */
export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: '仅管理员可查看用户列表' }, { status: 403 });
  }

  const url = new URL(req.url);
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
  const status = url.searchParams.get('status') ?? '';

  const db = readDb();
  let users = db.users.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (status === 'pending' || status === 'approved' || status === 'rejected') {
    users = users.filter((u) => (u.status ?? 'approved') === status);
  }
  if (q) {
    users = users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q),
    );
  }

  const pendingCount = db.users.filter((u) => (u.status ?? 'approved') === 'pending').length;

  return NextResponse.json({
    ok: true,
    pendingCount,
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      email: u.email ?? '',
      role: u.role,
      status: u.status ?? 'approved',
      reviewedAt: u.reviewedAt ?? null,
      createdAt: u.createdAt,
      projectCount: db.projects.filter((p) => p.ownerId === u.id).length,
    })),
  });
}
