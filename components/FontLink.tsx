'use client';

import { useEffect, useRef } from 'react';

/**
 * 中文字体子集较多（101 个 woff2，约 4.5MB，按 unicode-range 按需下载）。
 * 用 media="print" 让样式表以低优先级异步加载、不阻塞首屏渲染，
 * 就绪后再切回 media="all"；配合 font-display: swap，
 * 文字先用系统字体显示，字体就绪后无缝替换。
 */
export function FontLink() {
  const ref = useRef<HTMLLinkElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      el.media = 'all';
    };
    // 已加载完成（sheet 就绪）或等待 load 事件
    if (el.sheet) apply();
    else el.addEventListener('load', apply);
    return () => el.removeEventListener('load', apply);
  }, []);

  return (
    <link
      ref={ref}
      rel="stylesheet"
      href="/fonts/noto-sans-sc.css"
      media="print"
      data-font-css=""
    />
  );
}
