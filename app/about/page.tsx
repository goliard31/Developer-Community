import Link from 'next/link';
import type { Metadata } from 'next';

import { Icon } from '@/components/Icon';
import { GROUPS } from '@/lib/groups';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: '关于我们' };

export default async function AboutPage() {
  const user = await getCurrentUser();

  return (
    <>
      <section className="page-hero">
        <div className="shell-inner">
          <nav className="breadcrumb" aria-label="面包屑">
            <Link href="/">首页</Link>
            <span className="breadcrumb__sep">›</span>
            <span className="breadcrumb__current">关于我们</span>
          </nav>
          <h1 className="page-hero__title">关于我们</h1>
          <p className="page-hero__desc">
            社区项目站由三个开发组共同维护：项目、代码与设计在同一个屋檐下互相校对。
          </p>
          <div className="hero__buttons" style={{ justifyContent: 'flex-start' }}>
            {user ? (
              <Link href="/upload" className="btn btn--primary">
                <Icon name="upload" className="w-4 h-4" /> 上传项目
              </Link>
            ) : (
              <Link href="/login" className="btn btn--light">
                登录后上传项目
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 我们是谁 */}
      <section className="section">
        <div className="shell-inner">
          <div className="section__head" data-reveal>
            <span className="eyebrow">我们是谁</span>
            <h2 className="section__title">一个把作品摊开在阳光下的社区</h2>
            <p className="section__sub">
              我们相信最好的学习方式是把做的东西给别人看，然后听真实的人说哪里不好。
            </p>
          </div>
          <div className="card p-7" data-reveal>
            <p>
              社区项目站是一个用来存放和展示作品的固定场所：每个项目都有自己的页面，
              可以放代码、图文与视频，别人不需要装任何环境就能打开看。
            </p>
            <p className="mt-3">
              这里没有评分和排名，只有三个开发组各自的方向，以及他们正在做的事情。
              你可以按组浏览，也可以直接翻最新提交的项目。
            </p>
          </div>
        </div>
      </section>

      {/* 三个开发组 */}
      <section className="section">
        <div className="shell-inner">
          <div className="section__head" data-reveal>
            <span className="eyebrow">开发组</span>
            <h2 className="section__title">三个开发组</h2>
            <p className="section__sub">每个组有自己的方向，点进去看他们最近在做什么。</p>
          </div>
          <div className="project-grid stagger">
            {GROUPS.map((g) => (
              <article className="card p-7" key={g.key} data-reveal>
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md text-white"
                  style={{ background: g.color }}
                  aria-hidden="true"
                >
                  <Icon name={g.icon} className="w-5 h-5" />
                </span>
                <h3 className="mt-4 font-display font-black text-xl m-0">{g.name}</h3>
                <p className="mt-2 text-muted">{g.desc}</p>
                <Link href={`/groups/${g.key}`} className="btn btn--ghost mt-4">
                  查看项目
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 团队成员：内容待定 */}
      <section className="section">
        <div className="shell-inner">
          <div className="section__head" data-reveal>
            <span className="eyebrow">团队成员</span>
            <h2 className="section__title">开发组成员</h2>
            <p className="section__sub">这一节留给具体的人。</p>
          </div>
          <p className="empty-note">
            成员名单与介绍待补充：每位成员的姓名、所在组、负责的方向，以及一两个能拿得出手的作品。
          </p>
        </div>
      </section>
    </>
  );
}
