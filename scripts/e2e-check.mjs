/**
 * 端到端自检脚本（本地演示用）：
 * 注册 → 登录 → 上传 fixtures 文件夹 → 校验仓库页/代码/图文/视频/Range → 管理操作 → 清理
 * 运行：node scripts/e2e-check.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';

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
    /* 页面不是 JSON */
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

console.log(`\n[1/8] 注册测试用户 tester`);
{
  const { res, data } = await json('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      username: 'tester',
      password: 'tester123',
      displayName: '测试用户',
      email: 'tester@example.com',
    }),
  });
  if (res.status === 200 && data?.ok && data?.pending === true) ok('注册成功，进入待审核状态');
  else if (res.status === 409) ok('用户名 tester 已存在（沿用既有账号）');
  else bad(`注册失败 status=${res.status} body=${JSON.stringify(data)}`);
  const noEmail = await json('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'noemailuser', password: 'noemail123' }),
  });
  if (noEmail.res.status === 400) ok('缺少邮箱的注册被 400 拒绝');
  else bad(`缺少邮箱应返回 400，实际 ${noEmail.res.status}`);
  cookie = '';
}

console.log(`\n[2/8] 退出并以 admin / abc123 登录，审核 tester 后清理历史测试数据`);
{
  await req('/api/auth/logout', { method: 'POST' });
  const { res, data } = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'abc123' }),
  });
  if (res.status === 200 && data?.user?.role === 'admin') ok(`管理员登录成功`);
  else bad(`管理员登录失败 status=${res.status} body=${JSON.stringify(data)}`);
  const wrong = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'nope' }),
  });
  if (wrong.res.status === 401) ok('错误密码返回 401');
  else bad(`错误密码应返回 401，实际 ${wrong.res.status}`);

  // 待审核账号不能登录
  const db0 = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const pendingUser = (db0.users ?? []).find((u) => u.username === 'tester');
  if (pendingUser && (pendingUser.status ?? 'approved') === 'pending') {
    cookie = '';
    const blocked = await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'tester', password: 'tester123' }),
    });
    if (blocked.res.status === 403) ok('待审核用户登录被 403 拦截');
    else bad(`待审核用户应返回 403，实际 ${blocked.res.status}`);
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'abc123' }),
    });
    const pendingList = await json('/api/admin/users?status=pending');
    const listed = (pendingList.data?.users ?? []).some((u) => u.username === 'tester');
    if (pendingList.res.status === 200 && listed) ok('待审核列表包含 tester');
    else bad(`待审核列表异常 status=${pendingList.res.status}`);
    const approve = await json(`/api/admin/users/${pendingUser.id}/review`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'approve' }),
    });
    if (approve.res.status === 200 && approve.data?.user?.status === 'approved') ok('管理员同意 tester');
    else bad(`审核同意失败 status=${approve.res.status}`);
    cookie = '';
    const afterApprove = await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'tester', password: 'tester123' }),
    });
    if (afterApprove.res.status === 200) ok('审核通过后 tester 可登录');
    else bad(`审核后登录失败 status=${afterApprove.res.status}`);
    await req('/api/auth/logout', { method: 'POST' });
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'abc123' }),
    });
    const byName = await json('/api/admin/users?q=test');
    const byMail = await json('/api/admin/users?q=tester@example.com');
    if (
      byName.res.status === 200 &&
      (byName.data?.users ?? []).some((u) => u.username === 'tester') &&
      (byMail.data?.users ?? []).some((u) => u.username === 'tester')
    ) {
      ok('用户列表支持按用户名与邮箱搜索');
    } else bad('用户搜索异常');
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'abc123' }),
    });
  } else {
    ok('tester 已存在且非待审核状态，跳过审核步骤');
  }

  // 注意：这一步会删掉数据里所有现存项目（含演示项目）。默认关闭，
  // 需要彻底清理时显式加 E2E_CLEAN_ALL=1，否则只删本次自己创建的项目。
  // 历史教训：曾在本地带演示项目的情况下跑这套自检，结果演示数据被清空。
  const clean = await json('/api/projects');
  const stale = clean.data?.projects ?? [];
  if (process.env.E2E_CLEAN_ALL === '1') {
    for (const p of stale) {
      const del = await json(`/api/projects/${p.id}`, { method: 'DELETE' });
      if (del.res.status !== 200) bad(`删除历史项目 ${p.id} 失败 status=${del.res.status}`);
    }
    if (stale.length) ok(`已清理 ${stale.length} 个历史项目（E2E_CLEAN_ALL=1）`);
  } else if (stale.length) {
    ok(`保留 ${stale.length} 个现存项目（默认不清理，需要请设 E2E_CLEAN_ALL=1）`);
  }
  const savedCookie = cookie;
  cookie = '';
  const anon = await json('/api/projects', { method: 'POST', body: new FormData() });
  if (anon.res.status === 401) ok('未登录上传被 401 拦截');
  else bad(`未登录上传应返回 401，实际 ${anon.res.status}`);
  cookie = savedCookie;
}

console.log(`\n[3/8] 上传 fixtures 文件夹为项目`);
let projectId = '';
{
  const files = walk(FIX);
  const fd = new FormData();
  fd.set('title', '端到端自检项目');
  fd.set('description', '由 e2e-check.mjs 上传的测试项目，可删除。');
  fd.set('group', 'project');
  fd.set('tags', JSON.stringify(['自检', 'fixtures']));
  fd.set('paths', JSON.stringify(files.map((f) => f.rel)));
  for (const f of files) {
    const buf = fs.readFileSync(f.abs);
    fd.append('files', new File([buf], path.basename(f.rel)), path.basename(f.rel));
  }
  const { res, data } = await json('/api/projects', { method: 'POST', body: fd });
  if (res.status === 200 && data?.project?.id) {
    projectId = data.project.id;
    ok(`上传成功 id=${projectId} files=${data.project.files.length} skipped=${JSON.stringify(data.skipped ?? [])}`);
  } else bad(`上传失败 status=${res.status} body=${JSON.stringify(data)}`);
}

console.log(`\n[4/8] 项目列表与仓库页`);
let project = null;
{
  const { data } = await json('/api/projects');
  project = (data?.projects ?? []).find((p) => p.id === projectId) ?? null;
  if (project) ok(`项目出现在列表中（title=${project.title} fileCount=${project.fileCount}）`);
  else bad('项目未出现在 /api/projects');
  const page = await req(`/projects/${projectId}`);
  const html = await page.text();
  if (page.status === 200 && html.includes('src/index.ts') && html.includes('media/demo.mp4')) ok('仓库页渲染出文件表格');
  else bad(`仓库页异常 status=${page.status}`);
}

console.log(`\n[5/8] 代码 / Markdown / 图片 / 视频 浏览`);
for (const [rel, needle] of [
  ['src/index.ts', 'hljs'],
  ['README.md', 'markdown-body'],
  ['docs/guide.md', 'markdown-body'],
  ['images/diagram.png', '<img'],
]) {
  const res = await req(`/projects/${projectId}/blob/${rel}`);
  const html = await res.text();
  if (res.status === 200 && html.includes(needle)) ok(`${rel} 页面包含 ${needle}`);
  else bad(`${rel} 页面异常 status=${res.status} needle=${needle}`);
}
{
  const res = await req(`/projects/${projectId}/blob/media/demo.mp4`);
  const html = await res.text();
  if (res.status === 200 && html.includes('<video')) ok('视频页渲染 <video>');
  else bad(`视频页异常 status=${res.status}`);
  const range = await req('/api/files/' + projectId + '/media/demo.mp4', { headers: { range: 'bytes=0-1023' } });
  if (range.status === 206 && range.headers.get('accept-ranges') === 'bytes') {
    const buf = Buffer.from(await range.arrayBuffer());
    ok(`Range 请求 206，返回 ${buf.length} 字节，Content-Range=${range.headers.get('content-range')}`);
  } else bad(`Range 请求异常 status=${range.status}`);
  const img = await req('/api/files/' + projectId + '/images/diagram.png');
  if (img.status === 200 && (img.headers.get('content-type') ?? '').startsWith('image/')) ok('图片可下载且 content-type=image/*');
  else bad(`图片请求异常 status=${img.status}`);
}

console.log(`\n[6/8] 首页 / 组页 / 未登录拦截`);
{
  const home = await req('/');
  const homeHtml = await home.text();
  // 首页「最近上传」区块已换成环形卡片 hero（F-38，卡片由 WebGL 客户端渲染），
  // 初始 HTML 里不再出现项目标题，所以改为断言它的外壳（canvas + 布局结构）
  if (home.status === 200 && homeHtml.includes('ring-hero') && homeHtml.includes('ring__canvas')) {
    ok('首页环形卡片 hero 外壳正常（卡片由客户端绘制）');
  } else bad(`首页异常 status=${home.status}`);
  const group = await req('/groups/project');
  if (group.status === 200) ok('组页可访问');
  else bad(`组页异常 status=${group.status}`);
  const upload = await req('/upload');
  if (upload.status === 200) ok('登录后上传页可访问');
  else bad(`上传页异常 status=${upload.status}`);
}

console.log(`\n[7/8] 管理员操作（置顶 / 角色 / 删除）`);
{
  const pin = await json(`/api/projects/${projectId}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pinned: true }),
  });
  const after = await json('/api/projects');
  const pinnedNow = (after.data?.projects ?? []).find((p) => p.id === projectId)?.pinned;
  if (pin.res.status === 200 && pinnedNow === true) ok('管理员置顶成功（列表已生效）');
  else bad(`置顶失败 status=${pin.res.status} pinned=${pinnedNow}`);

  // 用户管理接口只有按 id 操作，这里直接用 data/db.json 取测试账号 id（本地演示）
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const me = (db.users ?? []).find((u) => u.username === 'tester');
  if (me) ok(`数据库中可读到 tester role=${me.role}`);
  else bad('数据库中找不到 tester');

  const role = await json(`/api/admin/users/${me.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ role: 'admin' }),
  });
  if (role.res.status === 200 && role.data?.user?.role === 'admin') ok('角色修改成功');
  else bad(`角色修改失败 status=${role.res.status}`);

  const adminPage = await req('/admin');
  const adminHtml = await adminPage.text();
  const search = await json('/api/admin/users?q=tester');
  const found = (search.data?.users ?? []).some((u) => u.username === 'tester');
  if (adminPage.status === 200 && found && adminHtml.includes('待审核')) {
    ok('管理页可访问，含待审核面板，用户列表可搜索到 tester');
  } else bad(`管理页异常 status=${adminPage.status} found=${found}`);
}

console.log(`\n[8/8] 清理测试数据`);
{
  const del = await json(`/api/projects/${projectId}`, { method: 'DELETE' });
  if (del.res.status === 200) ok('测试项目已删除');
  else bad(`删除项目失败 status=${del.res.status}`);
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const tester = (db.users ?? []).find((u) => u.username === 'tester');
  if (tester) {
    const delUser = await json(`/api/admin/users/${tester.id}`, { method: 'DELETE' });
    if (delUser.res.status === 200) ok('测试用户已删除');
    else bad(`删除用户失败 status=${delUser.res.status}`);
  }
  const left = await json('/api/projects');
  const mine = (left.data?.projects ?? []).filter((p) => p.id === projectId);
  if (mine.length === 0) ok('测试项目已删除');
  else bad('测试项目仍有残留');
  if ((left.data?.projects ?? []).length === 0) ok('项目列表已清空');
  else ok(`项目列表还剩 ${(left.data?.projects ?? []).length} 个现存项目（默认不清理他人数据）`);
}

console.log(failed === 0 ? '\nALL_E2E_OK' : `\nE2E_FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
