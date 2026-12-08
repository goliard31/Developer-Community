/**
 * 级联菜单 CascadeMenu + 详情页文件目录联动 端到端自检：
 * 打开/关闭延迟、安全区（斜向移动穿过行不高亮）、安全窗口（停留 1200ms 后切换）、
 * 关闭延迟（离开 360ms 才关）、拖拽 420ms、键盘导航、ARIA、调试浮层、
 * 以及在级联目录里选择目录后右栏文件表按目录过滤
 * 运行：node scripts/e2e-cascade.mjs [baseUrl]
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const SHOTS = path.resolve(process.cwd(), 'screens');
fs.mkdirSync(SHOTS, { recursive: true });

let cookie = '';
let failed = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const bad = (m) => {
  failed++;
  console.log(`  FAIL ${m}`);
};
const must = (cond, msg) => (cond ? ok(msg) : bad(msg));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 轮询等待条件成立，避免和 React effect / popover 顶层切换抢时序 */
async function waitFor(fn, msg, timeout = 3000) {
  const t0 = Date.now();
  for (;;) {
    let v = false;
    try {
      v = await fn();
    } catch {
      v = false;
    }
    if (v) {
      ok(msg);
      return true;
    }
    if (Date.now() - t0 > timeout) {
      bad(msg);
      return false;
    }
    await sleep(40);
  }
}

/** 轮询等待条件不成立 */
async function waitUntilGone(fn, msg, timeout = 3000) {
  const t0 = Date.now();
  for (;;) {
    let v = false;
    try {
      v = await fn();
    } catch {
      v = true;
    }
    if (!v) {
      ok(msg);
      return true;
    }
    if (Date.now() - t0 > timeout) {
      bad(msg);
      return false;
    }
    await sleep(40);
  }
}

/** 真实地把鼠标移到行中心；hover() 之后指针会漂到下一行，导致 220ms 打开延迟被取消 */
async function hoverRow(loc, ms = 40) {
  await waitScrollSettled();
  const box = await loc.boundingBox();
  if (!box) {
    const diag = await page.evaluate(() => {
      const root = document.querySelector('.cascade__level--root');
      const rows = Array.from(document.querySelectorAll('.cascade__level--root [role="menuitem"]'));
      return {
        rootExists: Boolean(root),
        rootOpen: root ? root.matches(':popover-open') : null,
        rowCount: rows.length,
        rowTexts: rows.map((r) => r.textContent),
        scrollY: Math.round(window.scrollY),
      };
    });
    throw new Error(`hoverRow 拿不到盒子：${JSON.stringify(diag)}`);
  }
  await page.mouse.move(5, 5);
  await sleep(60);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await sleep(ms);
}
/** html 有 scroll-behavior:smooth，Playwright 的 click 会触发平滑滚动；
 *  滚动没停就取 boundingBox 会拿到过期坐标，指针落到别的行上（曾导致子菜单不开、几何断言失败） */
async function waitScrollSettled(timeout = 2500) {
  const t0 = Date.now();
  let last = Number.NaN;
  for (;;) {
    const y = await page.evaluate(() => Math.round(window.scrollY));
    if (y === last) return y;
    last = y;
    if (Date.now() - t0 > timeout) return y;
    await sleep(60);
  }
}

/** 等进出场 transform 收敛到 none，否则 boundingBox 里含着 scale/translate，几何断言必错 */
async function waitTransformSettled(loc, timeout = 2500) {
  const t0 = Date.now();
  for (;;) {
    try {
      const t = await loc.evaluate((el) => getComputedStyle(el).transform);
      if (t === "none" || t === "matrix(1, 0, 0, 1, 0, 0)") return true;
    } catch {
      return true;
    }
    if (Date.now() - t0 > timeout) return false;
    await sleep(40);
  }
}
const isOpen = async (loc) => {
  // 元素已卸载时 evaluate 会抛异常，这里显式当成「不在顶层」
  if ((await loc.count()) === 0) return false;
  return loc.evaluate((el) => el.matches(':popover-open'));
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
    /* 非 JSON */
  }
  return { res, data, text };
}

async function login(username, password) {
  const { res, data } = await json('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  must(res.status === 200, `登录 ${username} status=${res.status}`);
  return data?.user ?? null;
}

/* ----------------------------------  fixtures  --------------------------------- */

const FILES = [
  ['README.md', '# 级联菜单自检\n\n根目录 README。\n'],
  ['docs/guide.md', '# 指南\n\n使用说明。\n'],
  ['docs/api/reference.md', '# API 参考\n\n接口说明。\n'],
  ['docs/api/errors.md', '# 错误码\n\n错误码表。\n'],
  ['src/index.ts', 'export const a = 1;\n'],
  ['src/components/Button.tsx', 'export const Button = () => null;\n'],
  ['src/components/Modal.tsx', 'export const Modal = () => null;\n'],
  ['src/lib/utils.ts', 'export const noop = () => {};\n'],
  ['images/logo.png', 'not-a-real-png-but-small'],
];

/* ----------------------------------  开始  ---------------------------------- */

console.log(`\n级联菜单自检 → ${BASE}`);
await login('admin', process.env.ADMIN_PASSWORD ?? 'abc123');

// 1. 造一个多级目录的测试项目（先清掉上次异常退出留下的同名项目）
const stale = await json('/api/projects');
for (const pr of stale.data?.projects ?? []) {
  if (pr.title === '级联菜单自检项目') {
    await json(`/api/projects/${pr.id}`, { method: 'DELETE' });
    ok(`清理上次残留的测试项目 ${pr.id}`);
  }
}
const form = new FormData();
for (const [p, body] of FILES) {
  form.append('files', new File([body], path.basename(p), { type: 'text/plain' }));
}
form.append('paths', JSON.stringify(FILES.map(([p]) => p)));
form.append('title', '级联菜单自检项目');
form.append('description', '验证安全区、三个延迟与目录过滤');
form.append('group', 'project');
form.append('tags', '自检,级联菜单');
const created = await json('/api/projects', { method: 'POST', body: form });
must(created.res.status === 200 || created.res.status === 201, `创建项目 status=${created.res.status}`);
const projectId = created.data?.project?.id ?? created.data?.id;
must(Boolean(projectId), `拿到项目 id=${projectId}`);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

// 让调试浮层可被打开（组件默认关）
await page.addInitScript(() => {
  window.__CASCADE_DEBUG__ = false;
});
await page.goto(`${BASE}/projects/${projectId}`, { waitUntil: 'networkidle' });
await page.waitForSelector('.repo-panel__cascade', { timeout: 10000 });

const picker = page.locator('.repo-panel__picker');
must(await picker.count() === 1, '详情页文件目录里有级联菜单触发器');
must((await picker.getAttribute('aria-haspopup')) === 'menu', '触发器 aria-haspopup=menu');
must((await picker.getAttribute('aria-expanded')) === 'false', '初始 aria-expanded=false');

// 2. 点击打开根级
//    先把触发器滚到视口中部：菜单是 popover，会跟着锚点走；
//    若锚点贴在视口底部，根级/子菜单会超出视口，指针根本落不进行里，
//    还会因为移出视口触发 pointerleave → 360ms 后整菜单关闭（曾误判为保护失效）。
await page.evaluate(() => new Promise((res) => { const el = document.querySelector('.repo-panel__picker'); el.scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(res, 150); }));
await waitScrollSettled();
await picker.click();
await waitScrollSettled();
// click() 内部还会做一次 scrollIntoViewIfNeeded（html 有 scroll-behavior:smooth），
// 慢网络/慢机器上滚动可能没播完，指针被留在原处、触发器被滚走 → pointerleave → 360ms 后菜单自己关了。
// 这里把鼠标放回触发器（触发 onPointerEnter 取消待关闭定时器），必要时重开一次。
const pickerBox = await picker.boundingBox();
if (pickerBox) await page.mouse.move(pickerBox.x + pickerBox.width / 2, pickerBox.y + pickerBox.height / 2);
const rootLevel = page.locator('.cascade__level--root');
must((await rootLevel.getAttribute('role')) === 'menu', '根级 role=menu');
await waitFor(() => isOpen(rootLevel), '根级进顶层（:popover-open）');
if (!(await isOpen(rootLevel))) {
  await picker.click();
  await waitFor(() => isOpen(rootLevel), '根级重开后进顶层（:popover-open）');
}
const rootRows = rootLevel.locator('[role="menuitem"]');
must((await rootRows.count()) === 4, `根级 4 行：docs/images/src/README.md（实际 ${await rootRows.count()}）`);
must((await rootRows.nth(0).textContent()).includes('docs'), '首行是目录 docs');
const rootTitle = await rootLevel.locator('.cascade__title').count();
must(rootTitle === 0, '根级不显示标题（只有子级显示所属文件夹名）');
// 上面几条断言在慢网络下可能拖过 360ms；若滚动把触发器带走导致菜单自关，这里补开一次
if (!(await isOpen(rootLevel))) {
  await picker.click();
  await waitFor(() => isOpen(rootLevel), '根级重开后进顶层（:popover-open）');
  const pb = await picker.boundingBox();
  if (pb) await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2);
}

// 3. 打开延迟：悬停 220ms 才生效；之前离开则取消
//    注意：从指针进入该行到移出该行的总耗时必须 < 220ms，否则定时器已经触发。
//    所以盒子一律在 hover 之前取好，hover 之后只做必要的移动。
const docsRow = page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'docs' });
const lvl0Box = await rootLevel.boundingBox();
const docsBox = await docsRow.boundingBox();
await hoverRow(docsRow, 20);
await sleep(60);
const lvl1Early = await page.locator('.cascade__level--child').count();
must(lvl1Early === 0, `悬停约 80ms 时子菜单还没开（实际 ${lvl1Early} 个）`);
// 移到本级的左侧内边距（仍是菜单内、但不在任何行上）：既取消该行的打开，
// 又不会触发整菜单的 360ms 关闭延迟
await page.mouse.move(lvl0Box.x + 3, docsBox.y + docsBox.height / 2);
await sleep(500);
must((await page.locator('.cascade__level--child').count()) === 0, '延迟内离开该行 → 取消打开');
must((await docsRow.getAttribute('data-state')) !== 'hovered', '取消后该行不再高亮');
must(await isOpen(rootLevel), '只是离开一行，整个菜单仍然开着');

// 4. 悬停 220ms 后子菜单打开，并带所属文件夹名标题
await hoverRow(docsRow);
await sleep(260);
const child = page.locator('.cascade__level--child').first();
await waitFor(() => child.count().then((c) => c === 1), '悬停 220ms 后子菜单打开');
must((await child.locator('.cascade__title').textContent())?.trim() === 'docs', '子菜单标题是所属文件夹名 docs');
must((await child.locator('[role="menuitem"]').count()) === 2, 'docs 下 2 行（api、guide.md）');

// 5. 第三级：docs/api 下展开
const apiRow = child.locator('[role="menuitem"]', { hasText: 'api' });
await hoverRow(apiRow);
await sleep(260);
const level2 = page.locator('.cascade__level--child').nth(1);
await waitFor(() => level2.count().then((c) => c === 1), '第三级打开');
must((await level2.locator('[role="menuitem"]').count()) === 2, 'docs/api 下 2 个文件');
await page.screenshot({ path: path.join(SHOTS, 'cascade-open-desktop.png'), fullPage: false });

// 6. 安全区：在【父级】里斜向移动穿过其它行，被穿过的行不得高亮、不得抢走子菜单。
//    场景：悬停根级 src 行 → 其子菜单向右侧打开 → 从 src 行斜向往子菜单移动，
//    途中跨过根级最后一行 README.md。
const srcRow = rootLevel.locator('[role="menuitem"]', { hasText: 'src' });
await hoverRow(srcRow);
await sleep(300);
const srcSub = page.locator('.cascade__level--child').first();
await waitFor(() => srcSub.count().then((c) => c === 1), 'src 子菜单打开');
const srcBox = await srcRow.boundingBox();
const rootBox = await rootLevel.boundingBox();
const subBox = await srcSub.boundingBox();
must(Boolean(srcBox && rootBox && subBox), '拿到 src 行/根级/子菜单几何');
must(
  Math.abs(subBox.x - (srcBox.x + srcBox.width - 8)) < 2,
  `子菜单与父行重叠 8px（子菜单 left=${subBox.x}，父行 right=${srcBox.x + srcBox.width}）`,
);
must(
  Math.abs(subBox.y - (srcBox.y - 6 - 17)) < 2,
  `子菜单首行与父行对齐（子菜单 top=${subBox.y}，期望 ${srcBox.y - 6 - 17}）`,
);
// 目标点：README.md 行内、靠近其右边缘（仍在带状安全区内、但在子菜单左侧之外）。
// 必须落在视口内——否则指针移出视口会触发 pointerleave → 360ms 后整菜单关闭，
// 安全窗口根本走不到 1200ms（曾因此误判为「保护失效」）。
const readmeRow = rootLevel.locator('[role="menuitem"]', { hasText: 'README.md' });
const readmeBox = await readmeRow.boundingBox();
must(Boolean(readmeBox), '拿到 README.md 行几何');
const targetX = Math.round(readmeBox.x + readmeBox.width - 24);
const targetY = Math.round(Math.min(readmeBox.y + readmeBox.height / 2, 860));
await page.mouse.move(srcBox.x + srcBox.width / 2, srcBox.y + srcBox.height / 2);
await page.mouse.move(targetX, targetY, { steps: 12 });
await sleep(400);
const readmeState = await readmeRow.getAttribute('data-state');
must(readmeState === 'skipped', `安全区内被穿过的行标记为 skipped（README.md state=${readmeState}）`);
await waitFor(() => isOpen(srcSub), '斜穿后 src 子菜单仍开着，没有被 README.md 抢走');
await page.screenshot({ path: path.join(SHOTS, 'cascade-safe-desktop.png'), fullPage: false });

// 7. 安全窗口：指针停在安全区内超过 1200ms，被穿过的普通行最终生效（收起更深子菜单）
await sleep(1000);
await waitUntilGone(() => isOpen(srcSub), '停留超过 1200ms 后安全窗口到期，README.md 生效并收起子菜单', 2500);

// 8. 关闭延迟：离开菜单 360ms 后才关；提前回来则取消
await hoverRow(page.locator('.cascade__anchor'));
await sleep(120);
await page.mouse.move(1180, 90); // 移出菜单（右上角空白处）
await sleep(150);
must(await isOpen(rootLevel), '离开 150ms 仍未关闭');
await page.mouse.move(1180, 40);
await sleep(500);
await waitUntilGone(() => isOpen(rootLevel), '离开 360ms 后整个菜单关闭', 1500);

// 9. 点击外部立即关闭
await waitScrollSettled();
await picker.click();
await sleep(120);
await waitFor(() => isOpen(rootLevel), '再次打开');
await page.mouse.click(720, 620);
await sleep(80);
await waitUntilGone(() => isOpen(rootLevel), '点击外部立即关闭', 800);

// 10. 键盘：Enter 打开、方向键移动、Right 展开、Left 返回、Escape 全关并还焦点
await picker.focus();
await page.keyboard.press('Enter');
await sleep(150);
await waitFor(() => isOpen(rootLevel), '键盘 Enter 打开菜单');
// 键盘打开（detail === 0）才把焦点移进首行；鼠标点击打开时不该有任何行被激活
must((await rootRows.nth(0).getAttribute('data-state')) === 'active', '键盘打开后焦点在首行 docs');
await page.keyboard.press('ArrowDown');
await sleep(60);
must((await rootRows.nth(1).getAttribute('data-state')) === 'active', 'ArrowDown 移到第二行 images');
await page.keyboard.press('ArrowDown');
await sleep(60);
must((await rootRows.nth(2).getAttribute('data-state')) === 'active', '再 ArrowDown 到第三行 src');
await page.keyboard.press('ArrowRight');
await sleep(200);
const kbChild = page.locator('.cascade__level--child').first();
await waitFor(() => kbChild.count().then((c) => c === 1), 'ArrowRight 展开 src 子菜单');
must((await kbChild.locator('[role="menuitem"]').count()) === 3, 'src 下 3 行');
await page.keyboard.press('ArrowLeft');
await sleep(150);
await waitUntilGone(() => page.locator('.cascade__level--child').count().then((c) => c > 0), 'ArrowLeft 返回上一级', 800);
must((await rootRows.nth(2).getAttribute('data-state')) === 'active', 'ArrowLeft 后焦点回到打开子菜单的 src 行');
await page.keyboard.press('Escape');
await sleep(120);
await waitUntilGone(() => isOpen(rootLevel), 'Escape 关闭整个菜单', 800);
const focused = await page.evaluate(() => document.activeElement?.className ?? '');
must(focused.includes('repo-panel__picker'), `Escape 后焦点还给触发器（实际 ${focused}）`);

// 11. 拖拽经过文件夹行 420ms 才打开
await page.evaluate(() => {
  window.__CASCADE_DEBUG__ = true;
  window.dispatchEvent(new Event('cascade-debug'));
});
await waitScrollSettled();
await picker.click();
await sleep(150);
const dragRow = page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'src' });
const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
await dragRow.dispatchEvent('dragover', { clientX: 10, clientY: 10, dataTransfer });
await sleep(250);
const dragEarly = await page.locator('.cascade__level--child').count();
must(dragEarly === 0, `拖拽悬停 250ms 时子菜单未开（实际 ${dragEarly}）`);
await sleep(250);
await waitFor(() => page.locator('.cascade__level--child').count().then((c) => c === 1), '拖拽悬停 420ms 后子菜单打开', 1500);

// 12. 调试浮层：画安全区 + 计时器（此刻 src 子菜单开着，安全区存在）
await page.evaluate(() => window.dispatchEvent(new Event('cascade-debug')));
await sleep(200);
const debugZone = page.locator('.cascade-debug__zone');
const debugPanel = page.locator('.cascade-debug__panel');
if ((await debugZone.count()) === 1) {
  const pts = await debugZone.getAttribute('points');
  ok(`调试浮层画出安全区三角形（${pts.split(' ').length} 个顶点）`);
  ok(`调试面板：${(await debugPanel.textContent()).split('\n')[0]}`);
} else {
  bad('调试浮层未出现');
}

// 13. 在级联目录里选择目录 → 右栏文件表按该目录过滤
await page.keyboard.press('Escape');
await sleep(200);
const fileRows = page.locator('.file-table tbody tr');
must((await fileRows.count()) === 9, `初始右栏 9 个文件（实际 ${await fileRows.count()}）`);
await page.screenshot({ path: path.join(SHOTS, 'cascade-browser-root-desktop.png') });

await waitScrollSettled();
await picker.click();
await sleep(200);
await page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'src' }).click();
await sleep(300);
must((await fileRows.count()) === 4, `选择 src 后右栏 4 个文件（实际 ${await fileRows.count()}）`);
const crumbCurrent = await page.locator('.repo-crumbs__item[aria-current="true"]').textContent();
must(crumbCurrent?.trim() === 'src', `面包屑当前段是 src（实际 ${crumbCurrent?.trim()}）`);
const meta = await page.locator('.repo-panel__head .file-meta').first().textContent();
must(meta.includes('src 下'), `计数提示标注了目录（${meta.trim()}）`);
must((await page.locator('.repo-panel__picker-label').textContent()) === 'src', '触发器显示当前目录 src');
must((await page.locator('.repo-tree').count()) === 0, '左栏目录树已移除（单栏布局）');
const panelW = (await page.locator('.repo-panel').boundingBox()).width;
must(panelW > 900, `文件面板占满整行宽度（实际 ${panelW.toFixed(0)}px）`);
await page.screenshot({ path: path.join(SHOTS, 'cascade-browser-src-desktop.png') });

// 面包屑回根；dir='' 时面包屑只有「全部」一段，所以进 docs 要走左栏/级联菜单
await page.locator('.repo-crumbs__item', { hasText: '全部' }).click();
await sleep(200);
must((await fileRows.count()) === 9, '点「全部」回到 9 个文件');
must((await page.locator('.repo-crumbs__item').count()) === 1, '根目录下面包屑只有「全部」一段');

await waitScrollSettled();
await picker.click();
await sleep(200);
await page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'docs' }).click();
await sleep(300);
must((await fileRows.count()) === 3, `级联菜单选 docs → 3 个文件（实际 ${await fileRows.count()}）`);
must((await page.locator('.repo-crumbs__item').count()) === 2, 'docs 下面包屑两段（全部 / docs）');
await page.locator('.repo-crumbs__item', { hasText: 'docs' }).first().click();
await sleep(200);
must((await fileRows.count()) === 3, `面包屑点 docs 段回到 docs 的 3 个文件（实际 ${await fileRows.count()}）`);
await page.locator('.repo-crumbs__item', { hasText: '全部' }).click();
await sleep(200);
must((await fileRows.count()) === 9, `面包屑「全部」回到 9 个文件（实际 ${await fileRows.count()}）`);
await page.locator('.repo-crumbs__item', { hasText: '全部' }).click();
await sleep(200);
must((await fileRows.count()) === 9, '面包屑「全部」回到 9 个文件');

// 14. 层级嵌套：子级锚定在父行右侧、重叠 8px、首行对齐
await waitScrollSettled();
await picker.click();
await sleep(200);
await hoverRow(page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'docs' }));
await sleep(280);
const nestParentBox = await page.locator('.cascade__level--root [role="menuitem"]', { hasText: 'docs' }).boundingBox();
const __nestSub = page.locator('.cascade__level--child').first();
await waitFor(() => __nestSub.count().then((c) => c === 1), 'docs 子菜单已渲染');
await waitTransformSettled(__nestSub);
const nestSubBox = await __nestSub.boundingBox();
const overlap = nestParentBox.x + nestParentBox.width - nestSubBox.x;
must(Math.abs(overlap - 8) <= 1.5, `子菜单与父行重叠 8px（实际 ${overlap.toFixed(1)}）`);
const firstSubRow = await page.locator('.cascade__level--child').first().locator('[role="menuitem"]').first().boundingBox();
must(Math.abs(firstSubRow.y - nestParentBox.y) <= 2, `子菜单首行与父行对齐（差 ${(firstSubRow.y - nestParentBox.y).toFixed(1)}px）`);

// 15. 触摸立即生效
await page.keyboard.press('Escape');
const touchCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true });
const touchPage = await touchCtx.newPage();
await touchPage.goto(`${BASE}/projects/${projectId}`, { waitUntil: 'networkidle' });
await touchPage.locator('.repo-panel__picker').tap();
await sleep(200);
await touchPage.locator('.cascade__level--root [role="menuitem"]', { hasText: 'docs' }).dispatchEvent('pointerover', {
  pointerType: 'touch',
  clientX: 100,
  clientY: 100,
});
await sleep(120);
await waitFor(() => touchPage.locator('.cascade__level--child').count().then((c) => c === 1), '触摸输入立即展开子菜单', 800);
await touchCtx.close();

// 16. 无 JS 时页面仍然可用（SSR 的树与表格都在）
const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
const noJsPage = await noJs.newPage();
await noJsPage.goto(`${BASE}/projects/${projectId}`, { waitUntil: 'domcontentloaded' });
must((await noJsPage.locator('.file-table tbody tr').count()) === 9, '禁用 JS 时文件表仍完整渲染');
must((await noJsPage.locator('.repo-panel__picker').count()) === 1, '禁用 JS 时级联触发器仍完整渲染');
must((await noJsPage.locator('.repo-crumbs__item').count()) === 1, '禁用 JS 时面包屑仍渲染');
await noJsPage.screenshot({ path: path.join(SHOTS, 'cascade-nojs-desktop.png'), fullPage: false });
await noJs.close();

// 17. 控制台干净
must(errors.length === 0, `无 console/page 错误${errors.length ? '：' + errors.slice(0, 3).join(' | ') : ''}`);

await page.screenshot({ path: path.join(SHOTS, 'cascade-debug-desktop.png'), fullPage: false });

// 18. 清理测试项目
const del = await json(`/api/projects/${projectId}`, { method: 'DELETE' });
must(del.res.status === 200, `删除测试项目 status=${del.res.status}`);
const after = await json('/api/projects');
must(
  !(after.data.projects ?? []).some((pr) => pr.title === '级联菜单自检项目'),
  `测试项目已删除，无级联菜单自检残留（剩余 ${after.data.projects.length} 个项目）`,
);

await browser.close();
console.log(failed === 0 ? '\nALL_CASCADE_OK' : `\nCASCADE_FAIL (${failed} 项)`);
process.exit(failed === 0 ? 0 : 1);
