import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { requireUser } from '@/lib/auth';
import { readDb, updateDb } from '@/lib/db';
import { COVER_PREFIX, coverDir, ensureDir, isImagePath, removeCoverFile } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_COVER_BYTES = 10 * 1024 * 1024; // 封面图最大 10MB

const unauthorized = () => NextResponse.json({ error: '请先登录' }, { status: 401 });

/**
 * POST /api/projects/[id]/cover —— 上传项目封面（owner 或 admin）
 * 文件保存到 storage/projects/<id>/.meta/cover/，不会出现在项目文件列表里
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 });
  if (project.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: '无权修改该项目' }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: '需要 multipart/form-data 请求' }, { status: 400 });
  }
  const file = form.get('cover');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: '请选择一张图片作为封面' }, { status: 400 });
  }
  if (file.size > MAX_COVER_BYTES) {
    return NextResponse.json({ error: '封面图片不能超过 10MB' }, { status: 400 });
  }
  if (!isImagePath(file.name)) {
    return NextResponse.json({ error: '封面只支持图片文件（png/jpg/webp/svg/gif）' }, { status: 400 });
  }

  const ext = path.extname(file.name).toLowerCase() || '.png';
  const rel = `${COVER_PREFIX}${crypto.randomBytes(8).toString('hex')}${ext}`;
  const dir = coverDir(id);
  ensureDir(dir);
  const abs = path.join(dir, path.basename(rel));
  fs.writeFileSync(abs, Buffer.from(await file.arrayBuffer()));

  updateDb((d) => {
    const p = d.projects.find((x) => x.id === id);
    if (!p) return;
    if (p.cover && p.cover !== rel) removeCoverFile(id, p.cover);
    p.cover = rel;
    p.updatedAt = new Date().toISOString();
  });

  return NextResponse.json({ ok: true, cover: rel });
}

/** DELETE /api/projects/[id]/cover —— 清除封面，恢复占位图 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 });
  if (project.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: '无权修改该项目' }, { status: 403 });
  }

  updateDb((d) => {
    const p = d.projects.find((x) => x.id === id);
    if (!p) return;
    removeCoverFile(id, p.cover);
    p.cover = undefined;
    p.updatedAt = new Date().toISOString();
  });

  return NextResponse.json({ ok: true });
}
