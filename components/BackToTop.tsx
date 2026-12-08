'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icon';

/** 返回顶部：滚动超过一屏后淡入，点击平滑回顶 */
export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      className="back-top animate-fade-in"
      aria-label="返回顶部"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
        })
      }
    >
      <Icon name="up" />
    </button>
  );
}
