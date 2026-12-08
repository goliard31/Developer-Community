'use client';

import { useEffect } from 'react';

/**
 * 把页脚的实际高度写进 CSS 变量 --footer-h。
 *
 * 用途：首页最后一屏（深色 CTA「现在开始 / 上传你的第一个项目」）需要和页脚
 * 落在同一个屏幕里，所以它的高度是「视口高度 - 页脚高度」。页脚是响应式的
 * （桌面 5 列、平板 2 列、手机 1 列，高度差一倍多），写死像素会在某个宽度出错，
 * 因此用 ResizeObserver 实测后交给 CSS 的 calc() 去算。
 *
 * JS 不可用时 globals.css 里的 var(--footer-h, 24rem) 会退回 24rem，
 * 桌面页脚约 381px（≈23.8rem），退化后误差很小。
 */
export function FooterSpacer() {
  useEffect(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer) return;

    const sync = () => {
      const h = Math.round(footer.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--footer-h', `${h}px`);
    };

    sync();

    const ro = new ResizeObserver(sync);
    ro.observe(footer);
    window.addEventListener('resize', sync);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, []);

  return null;
}
