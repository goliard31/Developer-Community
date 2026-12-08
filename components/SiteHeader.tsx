'use client';

import Link from 'next/link';

import CardNav, { type CardNavCta, type CardNavItem } from './CardNav';
import { useLogout } from './LogoutButton';
import type { PublicUser } from '@/lib/db';

/* ==========================================================================
   顶部导航（2026.11.24 换成 React Bits 的 CardNav）
   - 形状与尺寸按 React Bits 源码默认值：顶栏 60px、圆角 18px、内边距 8px，
     磨砂圆角条由 CardNav 面板自己画，.site-top 只做 fixed 定位外壳；
   - 四张卡：Home / 开发组 / 项目 / 账号（2026.11.25 按用户要求重排）：
       · Home = 首页 `/` + 关于我们 `/about`（独立页）
       · 开发组 = 项目组 / 研发组 / 设计组
       · 项目 = 上传项目 + 我的项目 +（仅管理员）管理后台；未登录只给最新项目
       · 账号 = 登录 + 注册；已登录只剩退出登录
     未登录 CTA「登录」、已登录 CTA「我的项目」；
    - 视觉条高 60px（源码默认），.site-top 另加 12px 上内边距让圆角条浮起来，
      合计仍占 72px，与 .hero 的 calc(100vh - 72px) 和各处 rootMargin -72px 对齐。
   ========================================================================== */

/** 与 globals.css 里 .hero.hero--waves 的 calc(100vh - 72px) 对齐 */
const TOP_BAR_HEIGHT = 60;

const LOGOUT_LABEL = '退出登录';

/** 本站 logo：渐变圆角方块 + 站点名，与页脚共用 .site-logo__mark */
function SiteLogo() {
  return (
    <>
      <svg className="site-logo__mark" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id="logoGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7b5fe2" />
            <stop offset="1" stopColor="#503281" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#logoGradient)" />
        <path
          d="M12 12h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H20l-5 4v-4h-3a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"
          fill="#fff"
        />
      </svg>
      <span className="site-top__name">社区项目站</span>
    </>
  );
}

export function SiteHeader({ user }: { user: PublicUser | null }) {
  const { busy: logoutBusy, logout } = useLogout();

  const items: CardNavItem[] = [
    {
      label: 'Home',
      description: '回到首页，或了解这个社区与开发组。',
      links: [
        { label: '首页', href: '/' },
        { label: '关于我们', href: '/about' },
      ],
    },
    {
      label: '开发组',
      description: '三个方向，各自的项目与成员。',
      links: [
        { label: '项目组', href: '/groups/project' },
        { label: '研发组', href: '/groups/rd' },
        { label: '设计组', href: '/groups/design' },
      ],
    },
    {
      label: '项目',
      description: user ? '上传新项目，或回到自己的项目列表。' : '社区里最新提交的项目。',
      links: user
        ? [
            { label: '上传项目', href: '/upload' },
            { label: '我的项目', href: '/dashboard' },
            ...(user.role === 'admin' ? [{ label: '管理后台', href: '/admin' }] : []),
          ]
        : [{ label: '最新项目', href: '/#latest' }],
    },
    {
      label: '账号',
      description: user ? '已登录，可退出当前账号。' : '登录后即可上传自己的项目。',
      links: user
        ? [{ label: logoutBusy ? '退出中…' : LOGOUT_LABEL }]
        : [
            { label: '登录', href: '/login' },
            { label: '注册', href: '/register' },
          ],
    },
  ];

  const cta: CardNavCta = user ? { label: '我的项目', href: '/dashboard' } : { label: '登录', href: '/login' };

  return (
    <div className="site-top">
      <div className="site-top__inner shell-inner">
        <CardNav
          logo={<SiteLogo />}
          logoAlt="社区项目站"
          logoHref="/"
          items={items}
          cta={cta}
          theme="light"
          surface="glass"
          openOn="click"
          cardEffect="rise"
          cardHeight={150}
          maxWidth={1148}
          menuLabel
          intro
          ariaLabel="主导航"
          linkComponent={Link}
          onLinkClick={(link) => {
            if (link.label === LOGOUT_LABEL && !logoutBusy) void logout();
          }}
        />
      </div>
    </div>
  );
}

/** 供自检脚本读取：顶栏高度（与 CSS 约定一致） */
export const TOP_BAR = TOP_BAR_HEIGHT;
