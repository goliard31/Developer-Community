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
const raw = setCookie[0] ?? '';
const cookie = raw.split(';')[0];

// 找一个已存在的项目来截图（不新建）
const list = await (await fetch(`${BASE}/api/projects`)).json();
const project = (list.projects ?? [])[0];
if (!project) {
  console.error('没有项目可截图');
  process.exit(1);
}
console.log('项目', project.id, project.title);

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addCookies([
  { name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: BASE },
]);
const p = await ctx.newPage();

// 关键：拦截 DELETE 请求，保证截图过程绝不会真的删掉演示项目
await p.route('**/api/projects/*', (route) => {
  if (route.request().method() === 'DELETE') {
    console.log('拦截到 DELETE，已阻止');
    return route.abort();
  }
  return route.continue();
});

await p.goto(`${BASE}/projects/${project.id}`, { waitUntil: 'networkidle' });
// 禁用平滑滚动，否则 scrollIntoView 后坐标漂移会让鼠标按下打偏
await p.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });

const btn = p.locator('.hold-button');
if ((await btn.count()) === 0) {
  console.error('.hold-button 不存在');
  process.exit(1);
}

await btn.scrollIntoViewIfNeeded();
await p.waitForTimeout(600);
const box = await btn.boundingBox();
console.log('按钮坐标', JSON.stringify(box));
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;

async function shotClip(name, pad = 24) {
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  await p.screenshot({
    path: `${OUT}/${PREFIX}${name}.png`,
    clip: {
      x,
      y,
      width: Math.min(1440 - x, box.width + pad * 2),
      height: box.height + pad * 2,
    },
  });
}

// 空闲态
await shotClip('holdbutton-idle');

// 按住中（约 60% 进度）
await p.mouse.move(cx, cy);
await p.mouse.down();
const holding = await p
  .waitForFunction(() => document.querySelector('.hold-button')?.getAttribute('data-phase') === 'holding', {
    timeout: 3000,
  })
  .then(() => true)
  .catch(() => false);
console.log('是否进入 holding:', holding);
await p.waitForTimeout(950);
const midP = await btn.evaluate((el) => el.style.getPropertyValue('--hb-p'));
await shotClip('holdbutton-holding');
await p.screenshot({ path: `${OUT}/${PREFIX}holdbutton-holding-full.png` });
console.log('按住中 --hb-p =', midP);

// 完成态：等 done 后截图（DELETE 已被拦截，项目安全）
await p.waitForFunction(
  () => document.querySelector('.hold-button')?.getAttribute('data-phase') === 'done',
  undefined,
  { timeout: 6000 },
);
await shotClip('holdbutton-done');
await p.mouse.up();
console.log('已进入 done 阶段并截图，DELETE 被拦截，项目未删除');

// 全页（展示按钮在操作条里的位置）
await p.goto(`${BASE}/projects/${project.id}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(400);
await p.screenshot({ path: `${OUT}/${PREFIX}holdbutton-page.png`, clip: { x: 0, y: 0, width: 1440, height: 620 } });

await b.close();
console.log('OK');
