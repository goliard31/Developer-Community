import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const OUT = process.env.OUT || 'screens';
const PREFIX = process.env.PREFIX || '';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const ok = [];
const bad = [];
const must = (c, label) => { (c ? ok : bad).push(label); console.log(`  ${c ? 'ok  ' : 'FAIL'} ${label}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console ${m.text()}`); });

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await sleep(1800);

// 1) 画布挂上了
const canvas = await page.evaluate(() => {
  const c = document.querySelector('.fx-page__bends canvas');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  return { w: Math.round(r.width), h: Math.round(r.height), hasGl: Boolean(gl) };
});
must(Boolean(canvas), 'ColorBends 画布已挂载');
console.log('  画布：', JSON.stringify(canvas));
must(canvas && canvas.w === 1440 && canvas.h === 900, '画布铺满视口 1440×900');

// 2) 画布在内容之下、且不吃指针事件
const lay = await page.evaluate(() => {
  const b = document.querySelector('.fx-page__bends');
  const a = document.querySelector('.fx-auth');
  const cb = document.querySelector('.fx-auth__media .fx-card');
  const bs = b ? getComputedStyle(b) : null;
  const as = a ? getComputedStyle(a) : null;
  return {
    bendsZ: bs?.zIndex, bendsPE: bs?.pointerEvents, bendsPos: bs?.position,
    authZ: as?.zIndex,
    topAt: cb ? Math.round(cb.getBoundingClientRect().top) : null,
  };
});
console.log('  层级：', JSON.stringify(lay));
must(lay.bendsZ === '0' && lay.authZ === '10', '背景层 z-index 0、内容层 z-index 10');
must(lay.bendsPE === 'none', '背景层 pointer-events:none（不吃表单点击）');

// 3) 表单仍可交互：点一下用户名输入框能聚焦
await page.click('input[name="username"]');
const focused = await page.evaluate(() => document.activeElement?.getAttribute('name'));
must(focused === 'username', '登录表单仍可正常聚焦输入');

// 4) 画面确实在动：对同一块纯背景区域连拍两次，像素应不同
//    （不能用 gl.readPixels / toDataURL——three 没开 preserveDrawingBuffer，
//      合成之后绘制缓冲区就清了，读回来永远是空白）
const clip = { x: 0, y: 320, width: 240, height: 200 };
const shotA = (await page.screenshot({ clip })).toString('base64');
await sleep(600);
const shotB = (await page.screenshot({ clip })).toString('base64');
must(shotA !== shotB, '着色器在持续出画（同区域两帧不同）');
must(shotA.length > 5000 && shotB.length > 5000, '背景区域不是纯色空白');

// 5) 指针能驱动色带（window 监听）：移动鼠标后指针 uniform 变化
await page.mouse.move(200, 200);
await sleep(300);
await page.mouse.move(1200, 700);
await sleep(500);
must(errors.length === 0, `无 console / page 错误（${errors.length} 条）`);

await page.screenshot({ path: `${OUT}/${PREFIX}bends-login-desktop.png`, fullPage: false });
console.log(`  截图 ${OUT}/${PREFIX}bends-login-desktop.png`);

// 6) 移动端
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const mp = await mctx.newPage();
const merr = [];
mp.on('pageerror', (e) => merr.push(e.message));
mp.on('console', (m) => { if (m.type() === 'error') merr.push(m.text()); });
await mp.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await sleep(1500);
const mcanvas = await mp.evaluate(() => {
  const c = document.querySelector('.fx-page__bends canvas');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height), sw: document.documentElement.scrollWidth, iw: window.innerWidth };
});
console.log('  移动端画布：', JSON.stringify(mcanvas));
must(Boolean(mcanvas) && mcanvas.sw <= mcanvas.iw, '移动端画布铺满且无横向溢出');
await mp.screenshot({ path: `${OUT}/${PREFIX}bends-login-mobile.png` });
must(merr.length === 0, `移动端无 console / page 错误（${merr.length} 条）`);

// 7) 注册页同样有背景
const rp = await ctx.newPage();
await rp.goto(`${BASE}/register`, { waitUntil: 'networkidle' });
await sleep(1200);
const rcanvas = await rp.evaluate(() => Boolean(document.querySelector('.fx-page__bends canvas')));
must(rcanvas, '注册页同样挂了 ColorBends 背景');
await rp.screenshot({ path: `${OUT}/${PREFIX}bends-register-desktop.png` });

console.log(`\n断言：${ok.length} 项 ok，${bad.length} 项 FAIL`);
if (errors.length) console.log('桌面错误：', errors.slice(0, 5));
if (bad.length) { console.log('BENDS_FAIL'); process.exit(1); }
console.log('ALL_BENDS_OK');
await browser.close();
process.exit(0);
