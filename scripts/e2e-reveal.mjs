/**
 * 客户端导航内容可见性回归自检（2026.11.24 追加）：
 * 曾经出现过"页面内容不刷新一下不出现"——根因是入场动效组件挂在全局 layout 上，
 * 客户端导航时不会重新挂载，新页面的 [data-reveal] / .stagger 元素从未被
 * IntersectionObserver 观察，于是一直停在 opacity:0。
 * 本脚本点链接做客户端导航，断言这些元素会变成可见，并检查 html.reveal-on 兜底类。
 *
 * 运行：node scripts/e2e-reveal.mjs [baseUrl]
 */
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? process.env.BASE_URL ?? 'http://127.0.0.1:3000';

let failed = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const bad = (m) => {
  failed++;
  console.log(`  FAIL ${m}`);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});

const scrollToFirstReveal = () =>
  page.evaluate(() => {
    const n = document.querySelector('[data-reveal], .stagger');
    if (n) window.scrollTo({ top: n.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
  });

const revealStats = () =>
  page.evaluate(() => {
    const nodes = [...document.querySelectorAll('[data-reveal], .stagger')];
    // 只统计“已经在视口里”的元素：视口外的元素本来就该等滚动后才显现
    // 与 IntersectionObserver 的 rootMargin '0px 0px -8% 0px' 对齐：
    // 只有顶部进入视口上部 92% 区域的元素才算“应该已显现”
    const inView = nodes.filter((n) => {
      const r = n.getBoundingClientRect();
      return r.top < window.innerHeight * 0.92 && r.bottom > 0 && r.height > 0;
    });
    return {
      total: nodes.length,
      inView: inView.length,
      hiddenInView: inView.filter((n) => !n.classList.contains('is-visible')).length,
    };
  });

// 首页改成“整屏面板”后，第一屏（hero）没有 reveal 元素，要先滚到它所在面板再等
// IntersectionObserver 异步回调（测量必须和滚动分开两个 task，否则读到的还未加 is-visible）。
// 轮询而不是固定 sleep：公网冷缓存下 React hydrate 本身就慢，固定 600ms 会把
// 「还没 hydrate」误报成「reveal 失效」。
const revealStatsAfterScroll = async (timeout = 8000) => {
  await scrollToFirstReveal();
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(300);
    const s = await revealStats();
    if (s.hiddenInView === 0 || Date.now() - t0 > timeout) return s;
  }
};

// 展开 CardNav 汉堡菜单。
// 三个坑都要绕：① 公网/冷缓存下 React hydrate 比 networkidle 晚，此时点击命中的是
// 没有 onPress 的裸 HTML 节点，菜单不会开。可靠的 hydrate 信号是「引擎 effect 已经把
// 面板高度写进行内样式」（render() 一挂载就会写 panel.style.height），React 19 已不在
// DOM 上暴露 __react* 属性，别用那种探测法；② 不能用 waitForSelector({state:'visible'})，
// 内容是 position:absolute + 祖先 overflow:hidden，Playwright 的 visible 判定偶发误判；
// data-open 才是「已展开」的唯一真相；③ data-shown 要等弹簧收完才移除，断言关闭时看
// data-open 而不是 data-shown。
// 2026.11.24 深夜修正：另一个会话把 CardNav 换成了新版——根元素上只写 --cn-* 自定义属性，
// 不再像旧版那样把面板高度写进行内样式（panel.style.height），所以旧 hydrate 信号永久为 false，
// cardNavHydrated() 会一直超时；React 19 也不再在 DOM 上暴露 __react* 属性，两种探测都不可用。
// 现在的做法是「点了才算」：这里只等汉堡按钮出现，真正等 hydrate 的活交给 openMenu() 里
// 那 12 次「点一下 → 看 data-open 有没有出现」的重试循环（按钮是 <button>，未 hydrate 时点击无副作用）。
const cardNavHydrated = () =>
  page.waitForSelector('.card-nav__menu', { timeout: 25000 });

const openMenu = async () => {
  await cardNavHydrated();
  for (let i = 0; i < 12; i++) {
    if (await page.evaluate(() => !!document.querySelector('.card-nav[data-open]'))) return true;
    await page.click('.card-nav__menu').catch(() => {});
    await page.waitForTimeout(300);
  }
  return page.evaluate(() => !!document.querySelector('.card-nav[data-open]'));
};

console.log('\n[1/4] 首页加载（整屏面板版：滚到第一个 reveal 元素所在面板）');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const home = await revealStatsAfterScroll();
console.log(`  info 首页 data-reveal 元素 ${home.total} 个，视口内 ${home.inView} 个，视口内未显现 ${home.hiddenInView} 个`);
if (home.inView > 0 && home.hiddenInView === 0) ok('首页视口内元素全部显现');
else bad(`首页视口内有 ${home.hiddenInView}/${home.inView} 个元素未显现`);
if (await page.evaluate(() => document.documentElement.classList.contains('reveal-on')))
  ok('html.reveal-on 兜底类已加上（JS 不可用时内容仍可见）');
else bad('缺少 html.reveal-on 类');

console.log('\n[2/4] 客户端导航到分组页（点链接，不刷新）');
// 2026.11.24 晚：顶部导航换成 React Bits CardNav，链接收在汉堡菜单的卡片里，
// 要先展开菜单、等卡片渲染出来再点「项目组」。openMenu 见上文。
await openMenu();
await page.waitForFunction(() => document.querySelectorAll('.card-nav__card').length > 0, null, {
  timeout: 4000,
});
await page.waitForTimeout(500);
await page.click('a[href="/groups/project"]').catch(async () => {
  await page.click('.card-nav__link:has-text("项目组")');
});
await page.waitForTimeout(1200);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(600);
const nav = await revealStatsAfterScroll();
console.log(`  info 分组页 data-reveal 元素 ${nav.total} 个，视口内 ${nav.inView} 个，视口内未显现 ${nav.hiddenInView} 个`);
if (nav.inView > 0 && nav.hiddenInView === 0) ok('客户端导航后分组页视口内元素全部显现');
else bad(`客户端导航后仍有 ${nav.hiddenInView}/${nav.inView} 个视口内元素不可见（刷新后才出现的 bug 复现）`);

console.log('\n[3/4] 再客户端导航回首页');
await page.click('a[href="/"]').catch(() => {});
await page.waitForTimeout(1200);
const back = await revealStatsAfterScroll();
console.log(`  info 返回首页 data-reveal 元素 ${back.total} 个，视口内 ${back.inView} 个，视口内未显现 ${back.hiddenInView} 个`);
if (back.inView > 0 && back.hiddenInView === 0) ok('返回首页视口内元素全部显现');
else bad(`返回首页仍有 ${back.hiddenInView}/${back.inView} 个视口内元素不可见`);

console.log('\n[4/4] 控制台干净');
if (errs.length === 0) ok('无 console / page 错误');
else bad(`出现 ${errs.length} 个错误：${errs.slice(0, 3).join(' | ')}`);

await browser.close();
console.log(failed === 0 ? '\nALL_REVEAL_OK' : `\nREVEAL_FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
