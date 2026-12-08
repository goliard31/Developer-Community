import { NextResponse } from 'next/server';
import fs from 'node:fs';
import { requireUser } from '@/lib/auth';
import { readDb, updateDb } from '@/lib/db';
import { resolveProjectFile, safeRelativePath } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ error: '请先登录' }, { status: 401 });

/**
 * DELETE /api/projects/[id]/files —— 删除项目中的单个文件（owner 或 admin）。
 * 请求体：{ "path": "相对项目根目录的路径" }
 */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;

  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 });
  if (project.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: '无权修改该项目' }, { status: 403 });
  }

  let body: { path?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求体不是合法 JSON' }, { status: 400 });
  }
  const rel = safeRelativePath(String(body.path ?? ''));
  if (!rel) return NextResponse.json({ error: '文件路径不合法' }, { status: 400 });
  if (!project.files.some((f) => f.path === rel)) {
    return NextResponse.json({ error: '项目中不存在该文件' }, { status: 404 });
  }

  const abs = resolveProjectFile(id, rel);
  if (abs && fs.existsSync(abs)) fs.rmSync(abs, { force: true });

  const coverWasThis = project.cover === rel;
  updateDb((db) => {
    const p = db.projects.find((x) => x.id === id);
    if (!p) return;
    p.files = p.files.filter((f) => f.path !== rel);
    p.updatedAt = new Date().toISOString();
    // 封面引用的是项目内图片时，删掉该图片后封面一并置空（封面本身存在 .meta 下，不会走到这里）
    if (coverWasThis) p.cover = undefined;
  });

  return NextResponse.json({ ok: true, deleted: rel, coverCleared: coverWasThis });
}
