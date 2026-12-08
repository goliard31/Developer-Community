// 详情页三栏布局量化检查：宽屏（1600）下三栏贴边、主体居中限宽；窄屏退化两栏。
// 用法：node probe-cols.mjs <projectId>
import { chromium } from 'playwright';

const base = process.argv[3] || 'http://127.0.0.1:3000';
const pid = process.argv[2];
const USER = 'admin';
const PASS = 'abc123';

const fmt = (b) => `x=${b.x.toFixed(0)} y=${b.y.toFixed(0)} w=${b.width.toFixed(0)} h=${b.height.toFixed(0)}`;

(async () => {
  const browser = await chromium.launch();
  for (const vp of [
    { width: 1600, height: 1000 },
    { width: 1280, height: 900 },
    { width: 1200, height: 900 },
    { width: 390, height: 844 },
  ]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[name=username]', USER);
    await page.fill('input[name=password]', PASS);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }).catch(() => {}),
      page.click('button[type=submit]'),
    ]);
    await page.goto(`${base}/projects/${pid}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const pick = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      };
      const layout = document.querySelector('.project-layout');
      const cs = layout ? getComputedStyle(layout) : null;
      return {
        layout: pick('.project-layout'),
        cols: cs ? cs.gridTemplateColumns : null,
        toc: pick('.toc'),
        main: pick('.project-main'),
        rail: pick('.toc-rail'),
        railDisplay: layout && document.querySelector('.toc-rail') ? getComputedStyle(document.querySelector('.toc-rail')).display : 'none',
      };
    });
    console.log(`\n--- viewport ${vp.width}x${vp.height} ---`);
    console.log('cols          :', m.cols);
    console.log('.project-layout:', m.layout ? fmt(m.layout) : '(none)');
    console.log('.toc           :', m.toc ? fmt(m.toc) : '(none)');
    console.log('.project-main  :', m.main ? fmt(m.main) : '(none)');
    console.log('.toc-rail      :', m.rail && m.railDisplay !== 'none' ? fmt(m.rail) : `hidden(${m.railDisplay})`);
    await ctx.close();
  }
  await browser.close();
})();
