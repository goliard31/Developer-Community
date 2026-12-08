import { NextResponse } from 'next/server';
import { requireAdmin, toPublicUser } from '@/lib/auth';
import { readDb, updateDb, type UserStatus } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 管理员审核注册用户：同意 / 拒绝 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: '仅管理员可执行该操作' }, { status: 403 });
  }
  const { id } = await ctx.params;

  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求体不是合法 JSON' }, { status: 400 });
  }
  if (body.action !== 'approve' && body.action !== 'reject') {
    return NextResponse.json({ error: '操作只能是 approve 或 reject' }, { status: 400 });
  }

  const target = readDb().users.find((u) => u.id === id);
  if (!target) return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  if (target.id === admin.id && body.action === 'reject') {
    return NextResponse.json({ error: '不能拒绝自己的账号' }, { status: 400 });
  }
  // 已通过的账号不需要重复审核，但仍允许管理员改为拒绝
  if (body.action === 'approve' && target.status === 'approved') {
    return NextResponse.json({ ok: true, user: toPublicUser(target), unchanged: true });
  }

  const status: UserStatus = body.action === 'approve' ? 'approved' : 'rejected';
  updateDb((db) => {
    const u = db.users.find((x) => x.id === id);
    if (u) {
      u.status = status;
      u.reviewedAt = new Date().toISOString();
    }
    // 拒绝时踢掉该用户的已有会话，避免已登录的会话继续可用
    if (status === 'rejected') {
      db.sessions = db.sessions.filter((s) => s.userId !== id);
    }
  });

  const after = readDb().users.find((u) => u.id === id);
  return NextResponse.json({ ok: true, user: after ? toPublicUser(after) : null });
}
