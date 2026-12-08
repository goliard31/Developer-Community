/**
 * 新建编辑能力演示项目：上传 fixtures + 设置封面与标签 + 置顶。
 * 运行：node scripts/seed-demo-editing.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const FIX = path.resolve(process.cwd(), 'scripts/fixtures');

let cookie = '';
async function req(url, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + url, { ...init, headers, redirect: 'manual' });
  for (const c of res.headers.getSetCookie?.() ?? []) cookie = c.split(';')[0];
  return res;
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

const login = await req('/api/auth/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: 'abc123' }),
});
if (login.status !== 200) throw new Error('admin 登录失败');
console.log('ok admin 已登录');

const form = new FormData();
const files = walk(FIX);
for (const f of files) form.append('files', new File([fs.readFileSync(f.abs)], path.basename(f.rel)));
form.append('paths', JSON.stringify(files.map((f) => f.rel)));
form.append('title', '社区项目站源码');
form.append('description', '本站自身源码：Next.js + TypeScript + Tailwind，含上传、仓库浏览、Markdown 与视频播放。');
form.append('group', 'project');
form.append('tags', 'Next.js,TypeScript,开源演示');

const created = await req('/api/projects', { method: 'POST', body: form });
const data = await created.json();
const id = data.project?.id;
if (!id) throw new Error('创建失败：' + JSON.stringify(data));
console.log(`ok 项目已创建 id=${id} files=${data.project.files?.length ?? '?'}`);

// 封面：上传一张，再切到项目内图片，验证两条路径都可用
const coverForm = new FormData();
coverForm.append(
  'cover',
  new File([fs.readFileSync(path.join(FIX, 'images/diagram.png'))], 'cover.png', { type: 'image/png' }),
);
const coverRes = await req(`/api/projects/${id}/cover`, { method: 'POST', body: coverForm });
console.log(`ok 上传封面 status=${coverRes.status} rel=${(await coverRes.json()).cover}`);

const pick = await req(`/api/projects/${id}`, {
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ cover: 'images/diagram.png' }),
});
console.log(`ok 选用项目内图片作封面 status=${pick.status}`);

const pin = await req(`/api/projects/${id}`, {
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ pinned: true }),
});
console.log(`ok 置顶 status=${pin.status}`);

console.log(`\nPROJECT_ID=${id}`);
