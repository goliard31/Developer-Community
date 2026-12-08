'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * 滚动入场动效：给页面里带 `data-reveal`（或 `.stagger` 容器）的元素在进入视口时
 * 加上 `is-visible`，触发 CSS 过渡。尊重 prefers-reduced-motion。
 *
 * 这个组件挂在全局 layout 上，客户端导航时【不会重新挂载】，所以必须：
 *  1. 监听 pathname 变化后重新扫描新页面的元素；
 *  2. 用 MutationObserver 兜底 `router.refresh()` 在同一路径插入的新节点。
 * 少了这两步，客户端导航过来的页面元素会一直是 `opacity: 0`，
 * 表现为"内容要刷新一下才出现"。
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsIO = 'IntersectionObserver' in window;

    const observed = new WeakSet<Element>();
    let raf = 0;

    let io: IntersectionObserver | null = null;
    if (supportsIO && !reduced) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io?.unobserve(entry.target);
            }
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      );
    }

    const scan = () => {
      raf = 0;
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal], .stagger'),
      );
      if (nodes.length === 0) return;
      if (!io) {
        nodes.forEach((el) => el.classList.add('is-visible'));
        return;
      }
      for (const el of nodes) {
        if (el.classList.contains('is-visible') || observed.has(el)) continue;
        observed.add(el);
        io.observe(el);
      }
    };

    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(scan);
    };

    schedule();

    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io?.disconnect();
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
