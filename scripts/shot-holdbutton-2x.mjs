import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
const OUT = process.env.OUT ?? 'D:/Blog/web-app/screens';
const PREFIX = process.env.PREFIX ?? '';

const login = await fetch(`${BASE}/api/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_PASSWORD ?? 'abc123' }),
});
const setCookie = login.headers.getSetCookie?.() ?? [];
const cookie = (setCookie[0] ?? '').split(';')[0];

const list = await (await fetch(`${BASE}/api/projects`)).json();
const project = (list.projects ?? [])[0];
if (!project) {
  console.error('没有项目');
  process.exit(1);
}

const b = await chromium.launch();
// 2 倍像素密度，方便看清液体填充边缘与文字反色
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await ctx.addCookies([
  { name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: BASE },
]);
const p = await ctx.newPage();
await p.goto(`${BASE}/projects/${project.id}`, { waitUntil: 'networkidle' });
await p.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });

const btn = p.locator('.hold-button');
await btn.scrollIntoViewIfNeeded();
await p.waitForTimeout(600);
const box = await btn.boundingBox();
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
console.log('按钮', JSON.stringify(box));

async function clip(name, pad = 18) {
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  await p.screenshot({
    path: `${OUT}/${PREFIX}${name}.png`,
    clip: { x, y, width: Math.min(1440 - x, box.width + pad * 2), height: box.height + pad * 2 },
  });
}

// 空闲
await clip('holdbutton-idle-2x');

// 依次截 4 个进度点，检查液体边缘与文字反色
await p.mouse.move(cx, cy);
await p.mouse.down();
for (const [ms, name] of [
  [300, 'holdbutton-p20-2x'],
  [400, 'holdbutton-p45-2x'],
  [400, 'holdbutton-p70-2x'],
]) {
  await p.waitForTimeout(ms);
  const prog = await btn.evaluate((el) => el.style.getPropertyValue('--hb-p'));
  await clip(name);
  console.log(name, '进度', prog);
}
await p.waitForFunction(
  () => document.querySelector('.hold-button')?.getAttribute('data-phase') === 'done',
  undefined,
  { timeout: 5000 },
);
await clip('holdbutton-done-2x');
await p.mouse.up();

await b.close();
console.log('OK');
