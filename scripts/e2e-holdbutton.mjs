import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
let failed = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const bad = (m) => {
  failed++;
  console.log(`  FAIL ${m}`);
};

// 登录拿 cookie
const login = await fetch(`${BASE}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_PASSWORD ?? 'abc123' }),
});
const setCookie = login.headers.getSetCookie?.() ?? [];
const cookie = (setCookie[0] ?? '').split(';')[0];
if (!cookie) {
  console.error('登录失败');
  process.exit(1);
}


/** 建一个只含 README 的小项目（上传接口要求至少一个文件） */
async function makeProject(title, group) {
  const fd = new FormData();
  fd.set('title', title);
  fd.set('group', group);
  fd.set('paths', JSON.stringify(['README.md']));
  fd.append('files', new Blob(['# ' + title + '\n\n长按删除自检。\n']), 'README.md');
  const r = await fetch(BASE + '/api/projects', { method: 'POST', headers: { cookie }, body: fd });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, id: j?.project?.id, body: j };
}

/** 项目是否还存在（列表里查，没有 GET /api/projects/[id] 端点） */
async function exists(id) {
  const r = await fetch(BASE + '/api/projects');
  const j = await r.json().catch(() => ({ projects: [] }));
  return (j.projects ?? []).some((x) => x.id === id);
}


/** 等到 HoldButton 真正 hydrate（--hb-w 有值）再操作 */
async function waitReady(page) {
  await page.waitForFunction(
    () => {
      const el = document.querySelector('.hold-button');
      return !!el && el.style.getPropertyValue('--hb-w') !== '';
    },
    undefined,
    { timeout: 15000 },
  );
}

/** 打开项目详情页并等到按钮可用 */
async function openProject(page, id) {
  await page.goto(`${BASE}/projects/${id}`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
  await waitReady(page);
}

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([
  { name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: BASE },
]);
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
p.on('console', (m) => {
  const t = m.text();
  // 忽略资源加载类噪声（删除后跳到首页时，被删项目页的 chunk 预取会 400）
  if (m.type() !== 'error') return;
  if (/Failed to load resource|Loading chunk|net::ERR/.test(t)) return;
  errs.push(t);
});

// 建一个一次性测试项目
let projectId = '';
{
  const made = await makeProject('HoldButton 测试项目', 'project');
  console.log('建项目:', made.status, made.id ?? JSON.stringify(made.body));
  if (!made.id) process.exit(1);
  projectId = made.id;
}

await openProject(p, projectId);

// 1) 组件存在
const btn = p.locator('.hold-button');
const count = await btn.count();
count === 1 ? ok('详情页有且仅有一个 .hold-button') : bad(`.hold-button 数量 ${count}`);
const text = (await btn.innerText()).trim();
text.includes('按住删除') ? ok(`按钮文案「${text.replace(/\s+/g, ' ')}」`) : bad(`按钮文案异常：${text}`);
const disabled = await btn.isDisabled();
disabled ? bad('按钮初始就是 disabled') : ok('按钮初始可用');
const size = await btn.evaluate((el) => el.getBoundingClientRect().height);
size >= 36 ? ok(`按钮高度 ${Math.round(size)}px ≥ 36px`) : bad(`按钮高度仅 ${Math.round(size)}px`);

// 2) 短按不触发删除（onTap 未绑定 → 什么都不该发生）
{
  await p.mouse.up().catch(() => {});
  const box = await btn.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(300);
  await p.mouse.up();
  await p.waitForTimeout(500);
  const phase = await btn.getAttribute('data-phase');
  phase === 'idle' ? ok('短按后回到 idle（未删除）') : bad(`短按后 phase=${phase}`);
  (await exists(projectId)) ? ok('短按后项目仍存在') : bad('短按后项目被删了');
  const pv = await btn.evaluate((el) => el.style.getPropertyValue('--hb-p'));
  Number(pv) < 0.5 ? ok(`短按后进度已回弹（--hb-p=${pv}）`) : bad(`短按后进度未回弹（--hb-p=${pv}）`);
}

// 3) 按到一半松手：不删除
{
  await p.mouse.up().catch(() => {});
  const box = await btn.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(900); // holdTime=1600，此处只到一半
  const midPhase = await btn.getAttribute('data-phase');
  const midP = Number(await btn.evaluate((el) => el.style.getPropertyValue('--hb-p')));
  midPhase === 'holding' ? ok('按住中 data-phase=holding') : bad(`按住中 phase=${midPhase}`);
  midP > 0.3 && midP < 0.95 ? ok(`按住中进度 ${midP.toFixed(2)} 在 0.3~0.95`) : bad(`按住中进度异常 ${midP}`);
  await p.mouse.up();
  await p.waitForTimeout(600);
  const afterPhase = await btn.getAttribute('data-phase');
  afterPhase === 'idle' ? ok('半途松手回到 idle') : bad(`半途松手 phase=${afterPhase}`);
  (await exists(projectId)) ? ok('半途松手后项目仍存在') : bad('半途松手后项目被删');
}

// 4) 按住到底：删除并跳转首页
{
  await openProject(p, projectId);
  const btn2 = p.locator('.hold-button');
  const n2 = await btn2.count();
  if (n2 !== 1) {
    bad(`第四块找不到按钮（count=${n2}）`);
  }
  const box = await btn2.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  // 等待进入 done 阶段（说明 onHold 已触发）
  let done = false;
  try {
    await p.waitForFunction(
      () => document.querySelector('.hold-button')?.getAttribute('data-phase') === 'done',
      { timeout: 4000 },
    );
    done = true;
  } catch {
    done = false;
  }
  await p.mouse.up();
  done ? ok('按住到底进入 done 阶段') : bad('按住到底未进入 done 阶段');
  const label = await btn2.locator('.hold-button__done').first().textContent().catch(() => '');
  const doneText = label.trim();
  /已删除|删除中/.test(doneText)
    ? ok(`完成态文案「${doneText}」`)
    : bad(`完成态文案异常：${label}`);

  await p.waitForTimeout(1500);
  const url = p.url();
  !url.includes(projectId) ? ok(`删除后已离开详情页（${new URL(url).pathname}）`) : bad(`删除后仍在详情页 ${url}`);
  (await exists(projectId)) ? bad('项目仍在列表中') : ok('项目已从列表消失');
}

// 5) 键盘长按：Enter 按住同样能触发
{
  const made = await makeProject('HoldButton 键盘测试', 'rd');
  const kid = made.id;
  if (!kid) {
    bad('键盘测试项目创建失败');
  } else {
    await openProject(p, kid);
    const kb = p.locator('.hold-button');
    await kb.focus();
    await p.keyboard.down('Enter');
    let kdone = false;
    try {
      await p.waitForFunction(
        () => document.querySelector('.hold-button')?.getAttribute('data-phase') === 'done',
        { timeout: 4000 },
      );
      kdone = true;
    } catch {
      kdone = false;
    }
    await p.keyboard.up('Enter');
    kdone ? ok('键盘按住 Enter 也能触发删除') : bad('键盘按住 Enter 未触发');
    await p.waitForTimeout(1200);
    (await exists(kid)) ? bad('键盘删除后项目仍存在') : ok('键盘删除后项目已消失');
  }
}

// 6) 无障碍：屏幕阅读器提示
{
  const made = await makeProject('HoldButton 无障碍测试', 'design');
  const aid = made.id;
  await openProject(p, aid);
  const hint = await p.locator('.hold-button__sr').innerText();
  hint.includes('秒') ? ok(`屏幕阅读器提示「${hint.trim()}」`) : bad(`提示文案异常：${hint}`);
  const described = await p.locator('.hold-button').getAttribute('aria-describedby');
  described ? ok(`aria-describedby 已设置（${described}）`) : bad('缺少 aria-describedby');

  // 清理
  if (aid) await fetch(`${BASE}/api/projects/${aid}`, { method: 'DELETE', headers: { cookie } });
}

errs.length === 0 ? ok('控制台无报错') : bad(`控制台 ${errs.length} 条报错：${errs.slice(0, 3).join(' | ')}`);

await b.close();
console.log(failed === 0 ? '\nALL_HOLDBUTTON_OK' : `\nHOLDBUTTON_FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
