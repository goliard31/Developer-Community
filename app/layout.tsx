import type { Metadata } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ToastProvider } from '@/components/Toast';
import { Reveal } from '@/components/Reveal';
import { BackToTop } from '@/components/BackToTop';
import { FontLink } from '@/components/FontLink';
import { FooterSpacer } from '@/components/FooterSpacer';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: {
    default: '社区项目站',
    template: '%s · 社区项目站',
  },
  description: '集中展示各开发组项目的社区站点：注册登录后上传自己的项目，网页内查看代码、图文与视频。',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="zh-CN">
      <head>
        {/* 入场动效只在 JS 可用时才隐藏元素，避免脚本失败导致内容永远不可见 */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('reveal-on')",
          }}
        />
        <FontLink />
      </head>
      <body className="min-h-screen flex flex-col">
        <ToastProvider>
          <SiteHeader user={user} />
          <main className="flex-1">{children}</main>
          <SiteFooter user={user} />
          <FooterSpacer />
          <Reveal />
          <BackToTop />
        </ToastProvider>
      </body>
    </html>
  );
}
