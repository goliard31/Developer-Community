'use client';

import { useEffect } from 'react';

/**
 * 项目详情页的文档站交互：
 * 1. 目录（TOC）滚动高亮：右侧内容区锚点目标进入视口时，给左侧 / 右侧对应链接加 `toc__link--active`；
 * 2. 代码块复制按钮：`figure.code-block` 标题栏上的「复制」点击后复制代码并短暂反馈「已复制」。
 *    按钮由 Markdown 渲染注入，这里用事件委托统一处理（HTML 字符串无法挂 React 事件）。
 */
export function DocBehaviors() {
  useEffect(() => {
    /* ---- 目录滚动高亮（左侧本页导航 / 右侧本篇内容共用） ---- */
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.toc__link[href^="#"]'),
    );
    const targets = links
      .map((a) => document.querySelector<HTMLElement>(a.getAttribute('href') ?? ''))
      .filter((el): el is HTMLElement => Boolean(el));

    let io: IntersectionObserver | null = null;
    if (links.length > 0 && targets.length > 0 && 'IntersectionObserver' in window) {
      const setActive = (el: HTMLElement) => {
        links.forEach((a) =>
          a.classList.toggle('toc__link--active', a.getAttribute('href') === `#${el.id}`),
        );
      };
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]) setActive(visible[0].target as HTMLElement);
        },
        { rootMargin: '-72px 0px -55% 0px', threshold: 0 },
      );
      targets.forEach((el) => io?.observe(el));
    }

    /* ---- 代码块复制按钮（事件委托） ---- */
    const timers: number[] = [];
    const flash = (btn: HTMLElement) => {
      btn.textContent = '已复制';
      btn.classList.add('is-copied');
      const timer = window.setTimeout(() => {
        btn.textContent = '复制';
        btn.classList.remove('is-copied');
      }, 1600);
      timers.push(timer);
    };
    const copyFrom = (btn: HTMLElement) => {
      const code = btn.closest('.code-block')?.querySelector('pre code')?.textContent ?? '';
      if (!code) return;
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(code).then(() => flash(btn));
      } else {
        flash(btn);
      }
    };
    const onClick = (event: MouseEvent) => {
      const btn = (event.target as HTMLElement | null)?.closest?.('.code-block__copy');
      if (btn instanceof HTMLElement) copyFrom(btn);
    };
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const btn = (event.target as HTMLElement | null)?.closest?.('.code-block__copy');
      if (btn instanceof HTMLElement) {
        event.preventDefault();
        copyFrom(btn);
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);

    return () => {
      io?.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeydown);
    };
  }, []);

  return null;
}
