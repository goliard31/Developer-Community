import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3107';
const OUT = process.env.OUT || 'screens';
const PREFIX = process.env.PREFIX || '';

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e)));
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
});

await p.goto(`${BASE}/`, { waitUntil: 'networkidle' });
const header = await p.locator('.card-nav__logo .site-logo__mark').first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { src: el.getAttribute('src'), w: Math.round(r.width), h: Math.round(r.height), tag: el.tagName };
});
const heroCount = await p.locator('.hero__logo-badge, .hero__logos').count();
const icons = await p.evaluate(() =>
  [...document.querySelectorAll('link[rel*="icon"]')].map((l) => l.getAttribute('href')),
);
await p.screenshot({ path: `${OUT}/${PREFIX}logo-home.png` });

await p.goto(`${BASE}/about`, { waitUntil: 'networkidle' });
const footer = await p.locator('.site-footer__logo .site-logo__mark').first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { src: el.getAttribute('src'), w: Math.round(r.width), h: Math.round(r.height) };
});
await p.locator('.site-footer__logo').scrollIntoViewIfNeeded();
await p.screenshot({ path: `${OUT}/${PREFIX}logo-footer.png` });

console.log(JSON.stringify({ header, heroCount, footer, icons, errors }, null, 2));
await b.close();
