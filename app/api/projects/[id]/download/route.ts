import { NextResponse } from 'next/server';
import fs from 'node:fs';
import { AsyncZipDeflate, Zip } from 'fflate';
import { readDb } from '@/lib/db';
import { resolveProjectFile } from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILES = 500; // 与上传上限一致
const MAX_TOTAL_BYTES = 2 * 1024 * 1024 * 1024; // 与上传单项目上限一致

/**
 * POST /api/projects/[id]/download —— 批量下载为 ZIP（流式，不占内存）。
 * 请求体：{ "files": ["相对路径", ...] }；不传或传空数组 = 下载整个项目。
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: '项目不存在' }, { status: 404 });

  let body: { files?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const requested = Array.isArray(body.files) ? body.files.map((v) => String(v)) : [];
  // 「下载整个项目」（不传 files）时排除视频文件：讲解视频体积大，打包慢、下载也慢，
  // 需要视频时可以在文件表里单独勾选。显式勾选的下载不受影响。
  const wholeProject = requested.length === 0;
  const excludedVideos = wholeProject ? project.files.filter((f) => f.kind === 'video') : [];
  const base = wholeProject ? project.files.filter((f) => f.kind !== 'video') : project.files;
  const picked = wholeProject ? base : base.filter((f) => requested.includes(f.path));

  if (picked.length === 0) {
    return NextResponse.json(
      {
        error: wholeProject
          ? '没有可下载的文件（整包下载不含视频，需要视频请在文件表中单独勾选）'
          : '没有可下载的文件',
      },
      { status: 400 },
    );
  }
  if (picked.length > MAX_FILES) {
    return NextResponse.json({ error: `一次最多下载 ${MAX_FILES} 个文件` }, { status: 400 });
  }
  const total = picked.reduce((s, f) => s + f.size, 0);
  if (total > MAX_TOTAL_BYTES) {
    return NextResponse.json({ error: '所选文件总大小超过 2GB，请分批下载' }, { status: 400 });
  }

  // 逐个校验磁盘文件存在，跳过已丢失的文件
  const items: { path: string; abs: string }[] = [];
  for (const f of picked) {
    const abs = resolveProjectFile(id, f.path);
    if (!abs || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
    items.push({ path: f.path, abs });
  }
  if (items.length === 0) {
    return NextResponse.json({ error: '所选文件在磁盘上不存在' }, { status: 404 });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const zip = new Zip((err, chunk, final) => {
        if (err) {
          controller.error(err);
          return;
        }
        controller.enqueue(chunk);
        if (final) controller.close();
      });
      try {
        for (const it of items) {
          const entry = new AsyncZipDeflate(it.path, { level: 6 });
          zip.add(entry);
          const rs = fs.createReadStream(it.abs);
          for await (const chunk of rs) {
            // fflate 的异步 worker 只能接收普通 Uint8Array，Node 的 Buffer 会抛 DataCloneError
            const u8 =
              chunk instanceof Uint8Array && chunk.constructor === Uint8Array
                ? chunk
                : new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
            entry.push(u8, false);
          }
          entry.push(new Uint8Array(0), true);
        }
        zip.end();
      } catch (e) {
        controller.error(e);
      }
    },
  });

  const safeName = project.title.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40) || 'project';
  // HTTP 头不能直接放非 ASCII：filename 用 ASCII 兜底，真实中文名走 filename*（RFC 5987）
  const fileName = `${safeName}-${items.length}files.zip`;
  const asciiName = /^[\x20-\x7e]+$/.test(fileName) ? fileName : 'project-files.zip';
  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Cache-Control': 'no-store',
      // 告诉前端整包下载排除了哪些视频，便于给出提示
      'X-Excluded-Videos': String(excludedVideos.length),
      'X-Excluded-Bytes': String(excludedVideos.reduce((s, f) => s + f.size, 0)),
    },
  });
}
