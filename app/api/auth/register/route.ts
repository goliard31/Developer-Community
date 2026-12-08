import { NextResponse } from 'next/server';
import { findUserByEmail, findUserByUsername, newId, updateDb } from '@/lib/db';
import { createPasswordHash } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: { username?: string; displayName?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求体不是合法 JSON' }, { status: 400 });
  }

  const username = (body.username ?? '').trim();
  const displayName = (body.displayName ?? '').trim() || username;
  // 邮箱统一转小写后比较与存储：一个邮箱只能注册一个账号
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: '用户名需为 3–20 位字母、数字、下划线或连字符' },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json({ error: '密码至少 6 位' }, { status: 400 });
  }
  if (displayName.length > 30) {
    return NextResponse.json({ error: '昵称最长 30 个字符' }, { status: 400 });
  }
  if (!email) {
    return NextResponse.json({ error: '请填写邮箱' }, { status: 400 });
  }
  if (email.length > 100 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
  }

  const result = updateDb((db) => {
    if (findUserByUsername(db, username)) {
      return { ok: false as const, reason: 'username' };
    }
    if (findUserByEmail(db, email)) {
      return { ok: false as const, reason: 'email' };
    }
    const { salt, passwordHash } = createPasswordHash(password);
    // 第一个注册的用户自动成为管理员并直接通过审核，保证站点初始可用
    const isFirst = db.users.length === 0;
    const user = {
      id: newId('u'),
      username,
      displayName,
      email,
      passwordHash,
      salt,
      role: isFirst ? ('admin' as const) : ('user' as const),
      status: isFirst ? ('approved' as const) : ('pending' as const),
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return { ok: true as const, user };
  });

  if (!result.ok) {
    const field = result.reason; // 'username' | 'email'
    return NextResponse.json(
      {
        error:
          field === 'email' ? '该邮箱已被注册，请更换邮箱或直接登录' : '该用户名已被使用，请更换',
        field,
      },
      { status: 409 },
    );
  }

  // 注册成功后不直接登录：需管理员审核通过
  return NextResponse.json({
    ok: true,
    pending: true,
    message: '注册成功，请等待管理员审核通过后再登录。',
  });
}
