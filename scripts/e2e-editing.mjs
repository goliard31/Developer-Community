/**
 * 项目编辑能力端到端自检（本地演示用）：
 * 登录 → 新建项目（README 引用相对图片）→ 上传封面 → 选用项目内图片作封面 →
 * 增删标签 → 追加文件 → 校验详情页渲染 / 封面图片可达 / .meta 不进文件列表 → 清理
 * 运行：node scripts/e2e-editing.mjs [baseUrl]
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

const must = (cond, msg) => (cond ? ok(msg) : bad(msg));

/** 去掉 React 流式渲染插入的 <!-- --> 注释，便于断言 */
function plain(text) {
  return text.replace(/<!-- -->/g, '');
}

let projectId = '';

console.log('\\n[1/10] admin / abc123 登录');
{
  const { res, data } = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'abc123' }),
  });
  must(res.status === 200 && data?.user?.role === 'admin', `管理员登录成功（status=${res.status}）`);
}

console.log('\\n[2/10] 新建项目：README 里引用 images/diagram.png');
{
  const form = new FormData();
  const readme = [
    '# 编辑能力自检项目',
    '',
    '![示意图](images/diagram.png)',
    '',
    '| 项目 | 说明 |',
    '| --- | --- |',
    '| 封面 | 支持上传与选用项目内图片 |',
    '| 标签 | 可增删 |',
    '',
    '- [本地文档](docs/guide.md)',
    '',
    '```ts',
    'export const hello = 1;',
    '```',
  ].join('\\n');
  form.append('files', new File([readme], 'README.md', { type: 'text/markdown' }));
  form.append(
    'files',
    new File([fs.readFileSync(path.join(FIX, 'images/diagram.png'))], 'diagram.png', {
      type: 'image/png',
    }),
  );
  form.append('paths', JSON.stringify(['README.md', 'images/diagram.png']));
  form.append('title', '编辑能力自检项目');
  form.append('description', '验证封面、标签、追加文件与 README 渲染');
  form.append('group', 'project');
  form.append('tags', '自检,项目编辑');

  const { res, data } = await json('/api/projects', { method: 'POST', body: form });
  if (res.status === 200 && data?.project?.id) {
    projectId = data.project.id;
    ok(`项目已创建 id=${projectId} 文件数=${data.project.files?.length ?? '?'}`);
  } else {
    bad(`创建项目失败 status=${res.status} body=${JSON.stringify(data)}`);
  }
}

if (projectId) {
  console.log('\\n[3/10] 上传封面图片');
  {
    const form = new FormData();
    form.append(
      'cover',
      new File([fs.readFileSync(path.join(FIX, 'images/diagram.png'))], 'cover.png', {
        type: 'image/png',
      }),
    );
    const { res, data } = await json(`/api/projects/${projectId}/cover`, { method: 'POST', body: form });
    const cover = data?.cover ?? '';
    must(res.status === 200 && cover.startsWith('.meta/cover/'), `封面上传成功 rel=${cover}`);
    if (cover) {
      const img = await req(`/api/files/${projectId}/${cover}`);
      const type = img.headers.get('content-type');
      must(
        img.status === 200 && type === 'image/png',
        `封面可直接访问 status=${img.status} type=${type}`,
      );
    }
  }

  console.log('\\n[4/10] 文件列表不含 .meta 元数据目录');
  {
    const { res, text } = await json(`/projects/${projectId}`);
    must(res.status === 200, `详情页 200`);
    const page = plain(text);
    must(!page.includes('blob/.meta'), '详情页文件列表未暴露 .meta 目录');
    must(!/file-name[^>]*>\s*\.meta/.test(page), '详情页文件表未出现封面文件');
  }

  console.log('\\n[5/10] 选用项目内图片作为封面');
  {
    const { res, data } = await json(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cover: 'images/diagram.png' }),
    });
    must(res.status === 200, `PATCH 封面为项目内图片 status=${res.status} ${JSON.stringify(data)}`);
    const detail = await json(`/projects/${projectId}`);
    must(
      detail.text.includes('/api/files/' + projectId + '/images/diagram.png'),
      '详情页封面指向项目内图片',
    );
  }

  console.log('\\n[6/10] 增加标签 / 删除标签');
  {
    const add = await json(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tags: ['自检', '项目编辑', '新增标签', '临时'] }),
    });
    must(add.res.status === 200, '增加标签成功');
    let { data } = await json('/api/projects');
    const found = (data?.projects ?? []).find((p) => p.id === projectId);
    must(
      (found?.tags ?? []).includes('新增标签') && (found?.tags ?? []).includes('临时'),
      `列表返回新增标签：${(found?.tags ?? []).join('、')}`,
    );
    const remove = await json(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tags: ['自检', '项目编辑', '新增标签'] }),
    });
    must(remove.res.status === 200, '删除标签成功');
    ({ data } = await json('/api/projects'));
    const after = (data?.projects ?? []).find((p) => p.id === projectId);
    must(
      !(after?.tags ?? []).includes('临时') && (after?.tags ?? []).length === 3,
      `删除后标签：${(after?.tags ?? []).join('、')}`,
    );
  }

  console.log('\\n[7/10] 追加文件');
  {
    const form = new FormData();
    form.append(
      'files',
      new File(['追加文件内容\\n'], 'appended.txt', { type: 'text/plain' }),
    );
    form.append('paths', JSON.stringify(['docs/appended.txt']));
    const { res, data } = await json(`/api/projects/${projectId}`, { method: 'POST', body: form });
    must(res.status === 200 && (data?.added ?? 0) === 1, `追加成功 status=${res.status}`);
    const { text } = await json(`/projects/${projectId}`);
    must(text.includes('docs/appended.txt'), '详情页出现追加的文件');
  }

  console.log('\\n[8/10] 详情页渲染 README（相对图片改写为站内地址）');
  {
    const { res, text } = await json(`/projects/${projectId}`);
    must(res.status === 200, '详情页 200');
    const page = plain(text);
    must(page.includes('项目说明（README.md）'), '详情页包含 README 卡片');
    must(page.includes('class="markdown-body"'), 'README 已渲染为 markdown-body');
    must(
      page.includes(`/api/files/${projectId}/images/diagram.png`),
      'README 内相对图片已改写为项目内文件地址',
    );
    must(page.includes(`/projects/${projectId}/blob/docs/guide.md`), '相对链接改写为项目内查看页');
  }

  console.log('\\n[9/10] blob 页同样支持相对图片');
  {
    const { res, text } = await json(`/projects/${projectId}/blob/README.md`);
    must(res.status === 200, 'README blob 页 200');
    must(
      plain(text).includes(`/api/files/${projectId}/images/diagram.png`),
      'blob 页图片地址已改写',
    );
  }

  console.log('\\n[10/10] 非所有者不能修改（权限校验）+ 审核拒绝分支');
  {
    await json('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'editor-probe',
        password: 'probe123',
        displayName: '探针',
        email: 'editor-probe@example.com',
      }),
    });
    // 管理员先在待审核列表里同意该账号，它才能登录
    const dbNow = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const probeId = (dbNow.users ?? []).find((u) => u.username === 'editor-probe')?.id ?? '';
    if (probeId) {
      const approve = await json(`/api/admin/users/${probeId}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      must(approve.res.status === 200, `管理员同意探针用户 status=${approve.res.status}`);
    }
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'editor-probe', password: 'probe123' }),
    });
    const { res } = await json(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tags: ['越权'] }),
    });
    must(res.status === 403, `非所有者 PATCH 被拒 status=${res.status}`);
    const cover = await json(`/api/projects/${projectId}/cover`, {
      method: 'POST',
      body: (() => {
        const f = new FormData();
        f.append('cover', new File([fs.readFileSync(path.join(FIX, 'images/diagram.png'))], 'x.png', { type: 'image/png' }));
        return f;
      })(),
    });
    must(cover.res.status === 403, `非所有者上传封面被拒 status=${cover.res.status}`);
    // 审核拒绝：该用户的所有会话被清除，再次登录被拒
    cookie = '';
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'abc123' }),
    });
    if (probeId) {
      const reject = await json(`/api/admin/users/${probeId}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'reject' }),
      });
      must(reject.res.status === 200 && reject.data?.user?.status === 'rejected', `管理员拒绝探针用户 status=${reject.res.status}`);
    }
    cookie = '';
    const blocked = await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'editor-probe', password: 'probe123' }),
    });
    must(blocked.res.status === 403, `被拒绝用户登录被 403 拦截 status=${blocked.res.status}`);
    await json('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'abc123' }),
    });
  }

  console.log('\\n[清理] 删除测试项目');
  {
    const { res } = await json(`/api/projects/${projectId}`, { method: 'DELETE' });
    must(res.status === 200, '测试项目已删除');
    const dir = path.join(process.env.STORAGE_DIR ?? path.resolve(process.cwd(), 'storage'), 'projects', projectId);
    must(!fs.existsSync(dir), '磁盘目录已删除');
  }
}

// 清理探针用户
try {
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  const probe = db.users.find((u) => u.username === 'editor-probe');
  if (probe) {
    db.users = db.users.filter((u) => u.username !== 'editor-probe');
    db.sessions = (db.sessions ?? []).filter((s) => s.userId !== probe.id);
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
    ok('探针用户已清理');
  }
} catch (err) {
  bad(`清理探针用户失败：${err.message}`);
}

console.log(failed === 0 ? '\\nALL_EDITING_OK' : `\\nFAILED_${failed}`);
process.exit(failed === 0 ? 0 : 1);
