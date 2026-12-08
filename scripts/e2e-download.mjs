/**
 * 批量下载 + 邮箱唯一性自检：
 * [1/3] 上传 fixtures 项目
 * [2/3] POST /api/projects/[id]/download 下载整个项目 → 校验 ZIP 魔数与条目数
 * [3/3] 选中部分文件下载 + 邮箱唯一（同邮箱不同大小写 → 409 + field=email）
 * 运行：node scripts/e2e-download.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';

const BASE = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const FIX = path.resolve(process.cwd(), 'scripts/fixtures');
const DB_FILE = process.env.DATA_DIR
  ? path.join(process.env.DATA_DIR, 'db.json')
  : path.resolve(process.cwd(), 'data/db.json');

let cookie = '';
let failed = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const bad = (m) => {
  failed++;
  console.log(`  FAIL ${m}`);
};

async function req(url, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + url, { ...init, headers, redirect: 'manual' });
  const set = res.headers.getSetCookie?.() ?? [];
  for (const c of set) cookie = c.split(';')[0];
  return res;
}
async function json(url, init) {
  const res = await req(url, init);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* ignore */
  }
  return { res, data, text };
}
function walk(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else out.push({ abs: path.join(dir, entry.name), rel });
  }
  return out;
}

// ---- 登录 admin（也可由调用方先登录）----
{
  const r = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      username: process.env.ADMIN_USERNAME ?? 'admin',
      password: process.env.ADMIN_PASSWORD ?? 'abc123',
    }),
  });
  if (r.res.status === 200) ok('已登录管理员');
  else bad(`管理员登录失败 status=${r.res.status} ${JSON.stringify(r.data)}`);
}

let projectId = '';
console.log('\n[1/3] 上传测试项目');
{
  const files = walk(FIX);
  const form = new FormData();
  form.append('title', '批量下载测试');
  form.append('group', 'project');
  form.append('tags', '下载,测试');
  for (const f of files) {
    const buf = fs.readFileSync(f.abs);
    form.append('files', new File([buf], f.rel, { type: 'application/octet-stream' }), f.rel);
    form.append('paths', f.rel);
  }
  const res = await req('/api/projects', { method: 'POST', body: form });
  const data = await res.json().catch(() => null);
  if (res.status === 200 && data?.ok) {
    projectId = data.project.id;
    ok(`项目已创建 ${projectId}（${data.project.files} 个文件）`);
  } else bad(`上传失败 status=${res.status} ${JSON.stringify(data)}`);
}

console.log('\n[2/3] 整包下载 ZIP');
if (projectId) {
  const res = await req(`/api/projects/${projectId}/download`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files: [] }),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get('content-type') ?? '';
  const disp = res.headers.get('content-disposition') ?? '';
  if (res.status !== 200) bad(`下载失败 status=${res.status}`);
  else if (!type.includes('application/zip')) bad(`content-type 不是 zip：${type}`);
  else if (buf.slice(0, 2).toString('hex') !== '504b') bad('ZIP 魔数不是 PK');
  else if (!disp.includes('attachment')) bad(`Content-Disposition 异常：${disp}`);
  else ok(`整包下载成功（${(buf.length / 1024).toFixed(1)} KB）`);
  try {
    const entries = Object.keys(unzipSync(buf));
    const source = walk(FIX);
    // 整包下载排除视频文件（2026.11.24 用户要求）
    const expect = source.filter((f) => !/\.(mp4|webm|mov|ogg|ogv|mkv|avi|m4v)$/i.test(f.rel)).length;
    const skipped = Number(res.headers.get('X-Excluded-Videos') ?? '0');
    if (entries.length === expect) ok(`ZIP 内 ${entries.length} 个条目与源一致（已排除视频）`);
    else bad(`ZIP 条目数 ${entries.length} != 源（除视频）${expect}`);
    if (skipped > 0) ok(`响应头 X-Excluded-Videos=${skipped}`);
    else bad('整包下载未报告排除的视频数');
    if (entries.some((e) => /\.(mp4|webm|mov|ogg|ogv|mkv|avi|m4v)$/i.test(e))) bad('ZIP 里仍含有视频');
    else ok('ZIP 内没有视频文件');
  } catch (e) {
    bad(`解压失败：${e.message}`);
  }
}

console.log('\n[3/3] 选中部分文件 + 邮箱唯一');
if (projectId) {
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const project = (db.projects ?? []).find((p) => p.id === projectId);
  const picked = (project?.files ?? []).slice(0, 2).map((f) => f.path);
  const res = await req(`/api/projects/${projectId}/download`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files: picked }),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  if (res.status !== 200) bad(`部分下载失败 status=${res.status}`);
  else {
    try {
      const entries = Object.keys(unzipSync(buf));
      if (entries.length === picked.length) ok(`选中下载成功（${picked.join(', ')}）`);
      else bad(`选中条目数 ${entries.length} != ${picked.length}`);
    } catch (e) {
      bad(`解压失败：${e.message}`);
    }
  }
  // 不存在的路径应被忽略（不会 500）
  const badRes = await req(`/api/projects/${projectId}/download`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ files: ['../etc/passwd', 'not/exists.txt'] }),
  });
  if (badRes.status === 400 || badRes.status === 404) ok(`非法/不存在路径被拒绝（${badRes.status}）`);
  else bad(`非法路径未被拒绝 status=${badRes.status}`);
}
{
  const mail = `batch-download-${Date.now()}@example.com`;
  const mk = (username, email) =>
    json('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, displayName: username, email, password: 'abc12345' }),
    });
  const first = await mk('batchmail1', mail);
  if (first.res.status === 200) ok('首次注册成功');
  else bad(`首次注册失败 status=${first.res.status}`);
  const same = await mk('batchmail2', mail.toUpperCase());
  if (same.res.status === 409 && same.data?.field === 'email') ok('同邮箱（不同大小写）被拒绝：409 field=email');
  else bad(`同邮箱未被拒绝 status=${same.res.status} ${JSON.stringify(same.data)}`);
  const other = await mk('batchmail3', `other-${mail}`);
  if (other.res.status === 200) ok('不同邮箱可正常注册');
  else bad(`不同邮箱注册失败 status=${other.res.status}`);
}

console.log('\n[cleanup] 清理测试数据');
{
  if (projectId) {
    const del = await req(`/api/projects/${projectId}`, { method: 'DELETE' });
    if (del.status === 200) ok('测试项目已删除');
    else bad(`删除项目失败 status=${del.status}`);
  }
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  for (const u of (db.users ?? []).filter((u) => /^batchmail\d$/.test(u.username))) {
    const r = await req(`/api/admin/users/${u.id}`, { method: 'DELETE' });
    if (r.status === 200) ok(`测试用户 ${u.username} 已删除`);
    else bad(`删除用户失败 ${u.username} status=${r.status}`);
  }
}

console.log(failed === 0 ? '\nALL_DOWNLOAD_OK' : `\nDOWNLOAD_FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
