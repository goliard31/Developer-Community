'use client';

import { useEffect } from 'react';

/**
 * 目录（TOC）滚动高亮：监听右侧内容区里的锚点目标，
 * 谁进入视口就给左侧对应链接加 `toc__link--active`。
 */
export function TocSpy() {
  useEffect(() => {
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.toc__link[href^="#"]'),
    );
    if (links.length === 0) return;

    const targets = links
      .map((a) => document.querySelector<HTMLElement>(a.getAttribute('href') ?? ''))
      .filter((el): el is HTMLElement => Boolean(el));
    if (targets.length === 0) return;

    if (!('IntersectionObserver' in window)) return;

    const setActive = (el: HTMLElement) => {
      links.forEach((a) =>
        a.classList.toggle(
          'toc__link--active',
          a.getAttribute('href') === `#${el.id}`,
        ),
      );
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target as HTMLElement);
      },
      { rootMargin: '-72px 0px -55% 0px', threshold: 0 },
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
