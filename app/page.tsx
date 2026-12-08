import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { GroupBookCard } from '@/components/GroupBookCard';
import { RingCards, type RingItem } from '@/components/RingCards';
import ShapeWaves from '@/components/ShapeWaves';
import { GROUPS } from '@/lib/groups';
import { readDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata = { title: '首页' };

export default async function HomePage() {
  const user = await getCurrentUser();
  const db = readDb();
  const projects = db.projects
    .slice()
    .sort((a, b) => (a.pinned === b.pinned ? b.updatedAt.localeCompare(a.updatedAt) : a.pinned ? -1 : 1));
  const latest = projects.slice(0, 3);
  const ringItems: RingItem[] = latest.map((p) => ({
    id: p.id,
    title: p.title,
    href: `/projects/${p.id}`,
  }));
  const ringPictures = latest
    .filter((p) => p.cover)
    .map((p) => `/api/files/${p.id}/${p.cover}`);

  return (
    <>
      {/* 首页整屏面板：一屏一屏，鼠标滚轮平滑切换（样式见 globals.css「整屏面板」段） */}
      <div className="page-panels">
      {/* Hero */}
      <section className="panel hero hero--waves" id="top">
        {/* 第一屏背景：WebGPU 波浪点阵（React Bits ShapeWaves，MIT 许可，
            见 components/ShapeWaves.tsx 与 lib/vgpu.ts）。
            WebGPU 不可用或渲染失败时组件不绘制画布，页面保留下方 .hero 的紫色渐变兜底。 */}
        <div className="hero-waves">
          <ShapeWaves
            shapes="mixed"
            cellSize={10}
            dotSize={0.75}
            color="#8b6df8"
            hoverColor="#ffffff"
            backgroundColor="#33254f"
            speed={1}
            scale={1.15}
            contrast={1}
            brightness={0.4}
            fade={0.3}
            interactive
            splashRadius={40}
            splashStrength={0.4}
            glow={0.4}
            intro
            introDuration={1.6}
          />
        </div>
        <div className="hero__inner">
          <h1 className="hero__title animate-fade-in-slow">一个社区，任何可能。</h1>
          <p className="hero__desc animate-fade-in-slow" style={{ animationDelay: '120ms' }}>
            社区项目站集中展示项目组、研发组、设计组的项目。注册登录后即可上传自己的项目，
            在网页里直接查看代码、Markdown 图文与视频。
          </p>
          <div className="hero__logos animate-fade-in-slow" style={{ animationDelay: '360ms' }}>
            <span className="hero__logo-item">合作机构 Logo（占位）</span>
            <span className="hero__logo-item">合作机构 Logo（占位）</span>
            <span className="hero__logo-item">合作机构 Logo（占位）</span>
            <span className="hero__logo-item">合作机构 Logo（占位）</span>
            <span className="hero__logos-note">Logo 图片待提供，此处为占位</span>
          </div>
        </div>
      </section>


      {/* 三个开发组 */}
      <section className="panel section" id="groups" style={{ background: '#f4f0fd' }}>
        <div className="shell-inner group-showcase">
          <div className="group-grid stagger">
            {GROUPS.map((g) => {
              const groupProjects = db.projects.filter((p) => p.group === g.key);
              const cover = groupProjects[0];
              const imageSrc = cover?.cover
                ? `/api/files/${cover.id}/${cover.cover}`
                : g.key === 'rd'
                  ? '/media/butterfly-source.png'
                  : '/media/cover-1.png';
              return <GroupBookCard key={g.key} group={g} count={groupProjects.length} imageSrc={imageSrc} />;
            })}
          </div>
        </div>
      </section>

      {/* 环形卡片（全屏 hero：画布铺满视口，标题与控件叠加在画布上） */}
      <section className="panel ring-hero" id="latest">
        {latest.length === 0 ? (
          <div className="shell-inner pt-28 tablet:pt-36">
            <div className="section__head" data-reveal>
              <span className="eyebrow">最新项目</span>
              <h2 className="section__title">最近上传的项目</h2>
              <p className="section__sub">
                环形卡片：Inside 视图站在环中央、外侧卡片从玻璃边缘滑过；Outside 视图从正面看环、卡片由远及近依次翻面。点按卡片将其带到正面，再次点按进入项目。
              </p>
            </div>
            <p className="empty-note">
              还没有任何项目。登录后进入
              <Link href="/upload">「上传项目」</Link>
              即可添加第一个项目。
            </p>
          </div>
        ) : (
          <>
            <div className="ring-hero__head">
              <div className="ring-hero__inner">
                <span className="eyebrow">最新项目</span>
                <h2 className="ring-hero__title">最近上传的项目</h2>
                <p className="ring-hero__sub">
                  Inside 视图站在环中央、外侧卡片从玻璃边缘滑过；Outside 视图从正面看环、卡片由远及近依次翻面。点按卡片将其带到正面，再次点按进入项目。
                </p>
              </div>
            </div>
            <RingCards items={ringItems} pictures={ringPictures} />
          </>
        )}
      </section>

      {/* 深色 CTA */}
      <section className="panel section section--dark" id="start">
        <div className="shell-inner">
          <div className="section__head section__head--center" data-reveal>
            <span className="eyebrow" style={{ color: '#fff470' }}>
              现在开始
            </span>
            <h2 className="section__title">上传你的第一个项目</h2>
            <p className="section__sub">
              支持代码文件、Markdown 图文与视频；上传后立即可在网页中查看，类似 GitHub 仓库的浏览体验。
            </p>
            <div className="hero__buttons">
              {user ? (
                <Link href="/upload" className="btn btn--primary">
                  <Icon name="upload" className="w-4 h-4" /> 上传项目
                </Link>
              ) : (
                <>
                  <Link href="/register" className="btn btn--primary">
                    注册账号
                  </Link>
                  <Link href="/login" className="btn btn--light">
                    已有账号，登录
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
