import Link from 'next/link';
import { Icon } from './Icon';
import { GROUPS } from '@/lib/groups';
import type { PublicUser } from '@/lib/db';

export function SiteFooter({ user }: { user: PublicUser | null }) {
  const isAdmin = user?.role === 'admin';

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Link href="/" className="site-footer__logo" aria-label="社区项目站 · 首页">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="site-logo__mark"
                src="/media/logo-mark.png"
                alt=""
                width={36}
                height={36}
                draggable={false}
              />
              <span>社区项目站</span>
            </Link>
            <p className="site-footer__tagline">
              集中展示各开发组项目的社区站点：注册登录后上传自己的项目，在网页里查看代码、图文与视频。
            </p>
            <div className="social-row">
              <a href="#" title="社交账号占位" aria-label="社交账号占位 1">
                <Icon name="github" className="w-4 h-4" />
              </a>
              <a href="#" title="社交账号占位" aria-label="社交账号占位 2">
                <Icon name="chat" className="w-4 h-4" />
              </a>
              <a href="#" title="社交账号占位" aria-label="社交账号占位 3">
                <Icon name="mail" className="w-4 h-4" />
              </a>
              <a href="#" title="社交账号占位" aria-label="社交账号占位 4">
                <Icon name="rss" className="w-4 h-4" />
              </a>
              <a href="#" title="社交账号占位" aria-label="社交账号占位 5">
                <Icon name="star" className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h6>社区</h6>
            <ul className="site-footer__list">
              <li>
                <Link href="/">首页</Link>
              </li>
              <li>
                <Link href="/#latest">最新项目</Link>
              </li>
            </ul>
          </div>

          <div>
            <h6>开发组</h6>
            <ul className="site-footer__list">
              {GROUPS.map((g) => (
                <li key={g.key}>
                  <Link href={`/groups/${g.key}`}>{g.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h6>开始</h6>
            <ul className="site-footer__list">
              {!user && (
                <li>
                  <Link href="/login">登录</Link>
                </li>
              )}
              {!user && (
                <li>
                  <Link href="/register">注册</Link>
                </li>
              )}
              {user && (
                <li>
                  <Link href="/dashboard">我的项目</Link>
                </li>
              )}
              {user && (
                <li>
                  <Link href="/upload">上传项目</Link>
                </li>
              )}
              {isAdmin && (
                <li>
                  <Link href="/admin">管理后台</Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h6>说明</h6>
            <ul className="site-footer__list">
              <li>
                <Link href="/about">关于我们</Link>
              </li>
              <li>版权信息（占位）</li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© 2026 社区项目站</span>
          <a href="#top">返回顶部 ↑</a>
        </div>
      </div>
    </footer>
  );
}
