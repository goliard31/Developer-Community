/**
 * 项目详情页新版式端到端自检（本地演示用）：
 * 侧边栏快速跳转（项目说明 + 分级标题 + 讲解视频 + 项目文件）→ 讲解视频渲染 →
 * 详情页不再显示大封面 → 删除单个文件（所有者可删 / 非所有者 403 / 磁盘同步删除）→
 * 删除被引用为封面的图片时封面置空 → 清理
 * 运行：node scripts/e2e-detail.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const FIX = path.resolve(process.cwd(), 'scripts/fixtures');
const DB_FILE = process.env.DATA_DIR
  ? path.join(process.env.DATA_DIR, 'db.json')
  : path.resolve(process.cwd(), 'data/db.json');
const STORAGE = process.env.STORAGE_DIR ?? path.resolve(process.cwd(), 'storage');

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

async function login(username, password) {
  const { res, data } = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  must(res.status === 200, `登录 ${username} status=${res.status} role=${data?.user?.role ?? '?'}`);
}

let projectId = '';

console.log('\n[1/9] admin 登录');
await login('admin', 'abc123');

console.log('\n[2/9] 新建项目：README 带分级标题 + 图片 + 视频 + 文本');
{
  const readme = [
    '# 详情页自检项目',
    '',
    '![示意图](images/diagram.png)',
    '',
    '## 项目背景',
    '',
    '这是一个用于验证侧边栏目录与讲解视频的演示项目。',
    '',
    '### 目标一',
    '验证标题锚点。',
    '',
    '### 目标二',
    '验证视频渲染。',
    '',
    '## 快速开始',
    '',
    '```bash',
    'npm install',
    '```',
  ].join('\n');
  const form = new FormData();
  form.append('files', new File([readme], 'README.md', { type: 'text/markdown' }));
  form.append(
    'files',
    new File([fs.readFileSync(path.join(FIX, 'images/diagram.png'))], 'diagram.png', {
      type: 'image/png',
    }),
  );
  form.append(
    'files',
    new File([fs.readFileSync(path.join(FIX, 'media/demo.mp4'))], 'demo.mp4', {
      type: 'video/mp4',
    }),
  );
  form.append('files', new File(['说明文档内容\n'], 'guide.md', { type: 'text/markdown' }));
  form.append('paths', JSON.stringify(['README.md', 'images/diagram.png', 'media/demo.mp4', 'docs/guide.md']));
  form.append('title', '详情页自检项目');
  form.append('description', '验证侧边栏、讲解视频与删除文件');
  form.append('group', 'project');
  form.append('tags', '自检,详情页');

  const { res, data } = await json('/api/projects', { method: 'POST', body: form });
  if (res.status === 200 && data?.project?.id) {
    projectId = data.project.id;
    ok(`项目已创建 id=${projectId} 文件数=${data.project.files?.length ?? '?'}`);
  } else {
    bad(`创建项目失败 status=${res.status} body=${JSON.stringify(data)}`);
  }
}

if (projectId) {
  console.log('\n[3/9] 详情页版式：文档页头 / 侧边栏 / 本篇内容 / 项目说明 / 讲解视频 / 项目文件');
  {
    const { res, text } = await json(`/projects/${projectId}`);
    must(res.status === 200, '详情页 200');
    const page = plain(text);
    must(
      page.includes('class="shell-inner project-layout project-layout--rail doc-page"'),
      '详情页使用「侧边栏 + 主体 + 本篇内容」三栏布局',
    );
    must(page.includes('id="readme"'), '存在「项目说明」锚点区块');
    must(page.includes('id="video"'), '存在「讲解视频」锚点区块');
    must(page.includes('id="files"'), '存在「项目文件」锚点区块');
    must(!page.includes('project-cover'), '详情页不再渲染大封面图');
    // 文档页头（面包屑 + 标题 + 元信息 + 简介导语）
    must(page.includes('breadcrumb breadcrumb--doc'), '页头使用文档站面包屑');
    must(/class="doc-title">详情页自检项目</.test(page), '文档页头含项目标题');
    must(page.includes('class="doc-callout"'), '文档页头含项目简介导语卡');
    must(page.includes('class="doc-meta"'), '文档页头含元信息行');
    // 注意：页头也有 <nav>，必须从侧边栏 nav 之后再找结束标签
    const tocStart = page.indexOf('class="toc__nav"');
    const toc = page.slice(tocStart, page.indexOf('</nav>', tocStart));
    must(toc.includes('href="#readme"'), '侧边栏含「项目说明」入口');
    must(toc.includes('href="#video"'), '侧边栏含「讲解视频」入口');
    must(toc.includes('href="#files"'), '侧边栏含「项目文件」入口');
    must(page.includes('class="toc__meta"'), '侧边栏含项目信息区');
    const headingLinks = (toc.match(/href="#sec-\d+"/g) ?? []).length;
    must(headingLinks >= 5, `侧边栏含分级标题锚点 ${headingLinks} 个`);
    must(/href="#sec-1"[^>]*title="详情页自检项目"/.test(toc), '一级标题进入侧边栏');
    must(/style="padding-left:30px"[^>]*href="#sec-2"/.test(toc), '二级标题有缩进分层');
    // 右栏：本篇内容（On this page）
    const railStart = page.indexOf('class="toc-rail__nav"');
    const rail = railStart > -1 ? page.slice(railStart, page.indexOf('</nav>', railStart)) : '';
    must(railStart > -1, '宽屏侧「本篇内容」目录已渲染');
    must((rail.match(/href="#sec-\d+"/g) ?? []).length >= 5, '本篇内容含分级标题锚点');
    must(rail.includes('href="#sec-3"'), '三级标题进入本篇内容');
    // Markdown 渲染：标题锚点 + 代码块标题栏 + 复制按钮 + hover 锚点
    must(page.includes('<video'), '讲解视频已渲染为视频播放器');
    must(
      page.includes(`/api/files/${projectId}/media/demo.mp4`),
      '讲解视频指向项目内视频文件',
    );
    const video = await req(`/api/files/${projectId}/media/demo.mp4`);
    must(video.status === 200 || video.status === 206, `视频文件可访问 status=${video.status}`);
    const anchorCount = (page.match(/<h[1-6] id="sec-\d+"/g) ?? []).length;
    must(anchorCount >= 5, `README 标题已注入锚点 ${anchorCount} 个`);
    must((page.match(/class="md-anchor"/g) ?? []).length >= 5, '标题带 hover 锚点链接');
    must(page.includes('class="code-block"'), '代码块渲染为带标题栏的卡片');
    must(page.includes('class="code-block__head"'), '代码块含标题栏');
    must(page.includes('class="code-block__lang">bash'), '代码块标题栏显示语言 bash');
    must(page.includes('class="code-block__copy"'), '代码块含复制按钮');
    must(
      page.includes(`/api/files/${projectId}/images/diagram.png`),
      'README 中的图片地址已改写为项目内接口地址',
    );
  }

  console.log('\n[4/9] 文件表出现删除按钮（所有者可见）');
  {
    const { text } = await json(`/projects/${projectId}`);
    const page = plain(text);
    must((page.match(/file-name--danger/g) ?? []).length >= 4, '每个文件行都有删除按钮');
    must(page.includes('管理此项目'), '管理面板入口可见');
  }

  console.log('\n[5/9] 删除单个文件：接口 + 页面 + 磁盘');
  {
    const del = await json(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: 'docs/guide.md' }),
    });
    must(del.res.status === 200, `删除接口 200 status=${del.res.status}`);
    const { text } = await json(`/projects/${projectId}`);
    must(!plain(text).includes('docs/guide.md'), '详情页已不显示被删文件');
    const gone = await req(`/api/files/${projectId}/docs/guide.md`);
    must(gone.status === 404, `被删文件下载返回 404 status=${gone.status}`);
    must(
      !fs.existsSync(path.join(STORAGE, 'projects', projectId, 'docs', 'guide.md')),
      '磁盘文件已删除',
    );
    const again = await json(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: 'docs/guide.md' }),
    });
    must(again.res.status === 404, `重复删除返回 404 status=${again.res.status}`);
  }

  console.log('\n[6/9] 删除被引用为封面的图片时，封面一并置空');
  {
    const patch = await json(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cover: 'images/diagram.png' }),
    });
    must(patch.res.status === 200, '先设置封面为项目内图片');
    const del = await json(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: 'images/diagram.png' }),
    });
    must(del.res.status === 200 && del.data?.coverCleared === true, '删除图片后封面被标记清除');
    const list = await json('/api/projects');
    const found = (list.data?.projects ?? []).find((p) => p.id === projectId);
    must(found && !found.cover, `项目 cover 已置空（当前 ${found?.cover ?? '空'}）`);
  }

  console.log('\n[7/9] 非所有者不能删除文件（权限校验）');
  {
    await json('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'detail-probe',
        password: 'probe123',
        displayName: '探针',
        email: 'detail-probe@example.com',
      }),
    });
    const dbNow = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const probeId = (dbNow.users ?? []).find((u) => u.username === 'detail-probe')?.id ?? '';
    if (probeId) {
      const approve = await json(`/api/admin/users/${probeId}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      must(approve.res.status === 200, `管理员同意探针用户 status=${approve.res.status}`);
    }
    await login('detail-probe', 'probe123');
    const del = await json(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: 'media/demo.mp4' }),
    });
    must(del.res.status === 403, `非所有者删除被拒 status=${del.res.status}`);
    await login('admin', 'abc123');
    if (probeId) {
      await json(`/api/admin/users/${probeId}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'reject' }),
      });
    }
  }

  console.log('\n[8/9] 删除视频后「讲解视频」区块隐藏');
  {
    const del = await json(`/api/projects/${projectId}/files`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: 'media/demo.mp4' }),
    });
    must(del.res.status === 200, '视频已删除');
    const { text } = await json(`/projects/${projectId}`);
    const page = plain(text);
    must(!page.includes('id="video"'), '无视频时详情页不再显示讲解视频区块');
    must(!page.includes('href="#video"'), '侧边栏同步去掉讲解视频入口');
  }

  console.log('\n[9/9] 清理测试项目');
  {
    const { res } = await json(`/api/projects/${projectId}`, { method: 'DELETE' });
    must(res.status === 200, '测试项目已删除');
    must(
      !fs.existsSync(path.join(STORAGE, 'projects', projectId)),
      '磁盘目录已删除',
    );
  }
}

// 清理探针用户
try {
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  const probe = db.users.find((u) => u.username === 'detail-probe');
  if (probe) {
    db.users = db.users.filter((u) => u.username !== 'detail-probe');
    db.sessions = (db.sessions ?? []).filter((s) => s.userId !== probe.id);
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
    ok('探针用户已清理');
  }
} catch (err) {
  bad(`清理探针用户失败：${err.message}`);
}

console.log(failed === 0 ? '\nALL_DETAIL_OK' : `\nFAILED_${failed}`);
process.exit(failed === 0 ? 0 : 1);
