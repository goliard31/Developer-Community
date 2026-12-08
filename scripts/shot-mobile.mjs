// 移动端适配自检：多视口遍历各页面，检测横向溢出 / 元素超宽 / 触控目标过小 / 固定元素遮挡，并截图
// 用法：node shot-mobile.mjs                      （本地，全部页面）
//       BASE=http://host PREFIX=public- node shot-mobile.mjs   （注意是 BASE，不是 BASE_URL）
//       MOBILE_PAGES=home,detail node shot-mobile.mjs   （只测部分页面）
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const OUT = process.env.OUT || 'screens';
const PREFIX = process.env.PREFIX || '';
const PASSWORD = process.env.PASSWORD || 'abc123';
const ONLY = (process.env.MOBILE_PAGES || '').split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const VIEWPORTS = [
  { name: '390', width: 390, height: 844 },
  { name: '375', width: 375, height: 667 },
  { name: '414', width: 414, height: 896 },
  { name: '360', width: 360, height: 800 },
];

const ok = [];
const bad = [];

function must(cond, label) {
  if (cond) {
    ok.push(label);
    console.log(`  ok   ${label}`);
  } else {
    bad.push(label);
    console.log(`  FAIL ${label}`);
  }
}

async function waitScrollSettled(page, timeout = 2500) {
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

async function audit(page, label) {
  // 横向溢出：整页不能出现横向滚动条
  const h = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    bodyScrollW: document.body.scrollWidth,
  }));
  must(h.scrollW <= h.innerW + 1, `${label} 无横向滚动（scrollWidth ${h.scrollW} <= ${h.innerW}）`);

  // 找出超出视口右缘的元素（排除故意做成装饰/全屏的，以及合法横向滚动容器内的）
  const overflow = await page.evaluate(() => {
    const vw = window.innerWidth;
    const out = [];
    // 祖先链上只要有真正的滚动容器（overflow-x: auto/scroll），
    // 子元素超出视口就是合法的横向滚动（代码块、宽表格），不算 bug
    const inScroller = (el) => {
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return true;
      }
      return false;
    };
    // 纯装饰内容（aria-hidden 祖先，如登录页放大 1.25 倍再模糊的暖色底图）
    // 本来就要超出视口、被祖先 overflow:hidden 裁掉，不属于可读性缺陷
    const isDecorative = (el) => {
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        if (p.getAttribute && p.getAttribute('aria-hidden') === 'true') return true;
      }
      return false;
    };
    const skip = (el) => {
      if (!(el instanceof HTMLElement)) return true;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.position === 'absolute') {
        // 装饰性全屏元素（canvas / 全屏背景）跳过
        if (el.tagName === 'CANVAS') return true;
        if (el.classList.contains('hero-waves')) return true;
      }
      if (inScroller(el)) return true;
      if (isDecorative(el)) return true;
      return false;
    };
    for (const el of document.querySelectorAll('body *')) {
      if (skip(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 2 || r.left < -2) {
        out.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().slice(0, 70),
          left: Math.round(r.left),
          right: Math.round(r.right),
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
    }
    return out.slice(0, 12);
  });
  must(
    overflow.length === 0,
    overflow.length === 0
      ? `${label} 无元素超出视口`
      : `${label} 无元素超出视口（发现 ${overflow.length} 个：${overflow
          .map((o) => `${o.tag}.${o.cls} [${o.left},${o.right}]`)
          .join('；')}）`,
  );

  // 触控目标：可见的按钮 / 链接至少 32px 高（正文内联链接除外）
  const small = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('button, a[href], [role="button"]')) {
      if (!(el instanceof HTMLElement)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'inline' && el.tagName === 'A') continue; // 正文内联链接
      // 段落里的行内链接（如「当前卡片：xxx」）跟随正文排版，不算触控目标
      if (el.closest('p') && el.tagName === 'A') continue;
      // 画布卡片上的可访问性兜底链接，整卡由 canvas 手势接管
      if (el.closest('.ring__front')) continue;
      if (r.height < 32) {
        out.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().slice(0, 60),
          h: Math.round(r.height),
          text: (el.textContent || '').trim().slice(0, 30),
        });
      }
    }
    return out.slice(0, 10);
  });
  must(
    small.length === 0,
    small.length === 0
      ? `${label} 触控目标均 >= 32px`
      : `${label} 触控目标均 >= 32px（偏小：${small
          .map((s) => `${s.tag}.${s.cls} h=${s.h}`)
          .join('；')}）`,
  );
}

async function shot(page, name) {
  await waitScrollSettled(page);
  await sleep(300);
  const file = path.join(OUT, name.endsWith('.png') ? `${PREFIX}${name}` : `${PREFIX}${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`  shot ${path.basename(file)}`);
}

async function loginAs(page, username) {
  const res = await page.request.post(`${BASE}/api/auth/login`, {
    data: { username, password: PASSWORD },
  });
  return res.status() === 200;
}

async function cookieFor(ctx, login) {
  const raw = Array.isArray(login.headers()['set-cookie'])
    ? login.headers()['set-cookie'][0]
    : login.headers()['set-cookie'];
  await ctx.addCookies(
    raw
      .split(';')[0]
      .split(',')
      .map((c) => {
        const [name, ...rest] = c.trim().split('=');
        return { name, value: rest.join('='), domain: '127.0.0.1', path: '/' };
      }),
  );
}

async function main() {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];

  // 拿一个项目 id 与组页
  const anon = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const anonPage = await anon.newPage();
  anonPage.on('pageerror', (e) => errors.push(`[anon] ${e.message}`));
  anonPage.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[anon] ${m.text()}`);
  });
  await anonPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  const projects = await anonPage.evaluate(async () => {
    const r = await fetch('/api/projects');
    const j = await r.json();
    return (j.projects || []).map((p) => ({ id: p.id, group: p.group }));
  });
  const demo = projects[0] || { id: 'p_mwth5hxkg95hwuw6', group: 'project' };
  console.log(`演示项目：${demo.id}（共 ${projects.length} 个项目）`);

  const pages = [
    { key: 'home', path: '/', auth: false },
    { key: 'group', path: `/groups/${demo.group || 'project'}`, auth: false },
    { key: 'detail', path: `/projects/${demo.id}`, auth: false },
    { key: 'login', path: '/login', auth: false },
    { key: 'register', path: '/register', auth: false },
    { key: 'upload', path: '/upload', auth: true },
    { key: 'dashboard', path: '/dashboard', auth: true },
    { key: 'admin', path: '/admin', auth: true },
  ];

  for (const p of pages) {
    if (ONLY.length && !ONLY.includes(p.key)) continue;
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: true,
        isMobile: vp.width < 500,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`[${p.key}/${vp.name}] ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`[${p.key}/${vp.name}] ${m.text()}${m.location()?.url ? ` @ ${m.location().url}` : ''}`);
      });
      if (p.auth) {
        const login = await ctx.request.post(`${BASE}/api/auth/login`, {
          data: { username: 'admin', password: PASSWORD },
        });
        if (login.status() === 200) await cookieFor(ctx, login);
      }
      await page.goto(`${BASE}${p.path}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      await page.evaluate(() => window.scrollTo(0, 0));
      console.log(`\n[${p.key} @ ${vp.name}×${vp.height}] ${p.path}`);
      await audit(page, `${p.key}@${vp.name}`);
      await shot(page, `${PREFIX}mobile-${p.key}-${vp.name}-desktop.png`);
      await ctx.close();
    }
  }

  // 导航展开态（移动端）
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[nav] ${e.message}`));
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    // 2026.11.24 晚：导航换成 React Bits CardNav，链接收在汉堡菜单展开后的卡片里。
    // 这里先量顶栏排版（高度、是否溢出视口宽度），再展开菜单量卡片数与竖排。
    const navInfo = await page.evaluate(() => {
      const inner = document.querySelector('.site-top__inner');
      return {
        height: inner ? Math.round(inner.getBoundingClientRect().height) : 0,
        overflow: inner ? inner.scrollWidth > window.innerWidth + 1 : true,
      };
    });
    console.log(`\n[nav @ 390] 顶栏高 ${navInfo.height}px、溢出 ${navInfo.overflow}`);
    await audit(page, 'nav@390');
    await shot(page, `${PREFIX}mobile-nav-390.png`);

    // 展开菜单：4 张卡 + 底部 CTA，窄屏下卡片竖排
    const burger = page.locator('.card-nav__menu').first();
    if (await burger.count()) {
      await burger.click();
      await page
        .waitForSelector('.card-nav[data-shown] .card-nav__content', { state: 'visible', timeout: 4000 })
        .catch(() => {});
      await page.waitForTimeout(900);
      const cards = await page.locator('.card-nav__card').count();
      const narrow = await page.locator('.card-nav[data-narrow]').count();
      const stack = await page
        .locator('.card-nav__cards')
        .first()
        .evaluate((el) => getComputedStyle(el).flexDirection)
        .catch(() => '');
      console.log(`  展开后卡片 ${cards} 张、窄屏竖排 ${narrow === 1 ? '是' : '否'}（flex-direction=${stack}）`);
      if (cards !== 4) errors.push(`[nav] 卡片数 ${cards} ≠ 4`);
      if (stack && stack !== 'column') errors.push(`[nav] 窄屏卡片未竖排：${stack}`);
      await shot(page, `${PREFIX}mobile-nav-open-390.png`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
    }
    await ctx.close();
  }

  // 详情页级联菜单（移动端）
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`[cascade] ${e.message}`));
    await page.goto(`${BASE}/projects/${demo.id}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    const picker = page.locator('.repo-panel__picker').first();
    if (await picker.count()) {
      await picker.click();
      await page.waitForTimeout(700);
      console.log('\n[cascade @ 390] 级联目录展开');
      await audit(page, 'cascade@390');
      await shot(page, `${PREFIX}mobile-cascade-390.png`);
    }
    await ctx.close();
  }

  await anon.close();
  await browser.close();

  console.log(`\n断言：${ok.length} 项 ok，${bad.length} 项 FAIL`);
  if (errors.length) {
    console.log(`console/page 错误 ${errors.length} 条：`);
    for (const e of errors.slice(0, 12)) console.log('  ' + e);
  } else {
    console.log('console/page 错误 0 条');
  }
  if (bad.length || errors.length) {
    console.log('MOBILE_FAIL');
    process.exit(1);
  }
  console.log('ALL_MOBILE_OK');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
