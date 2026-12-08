import Link from 'next/link';
import { notFound } from 'next/navigation';
import fs from 'node:fs';
import { ProjectPageHeader } from '@/components/ProjectPageHeader';
import { Icon } from '@/components/Icon';
import { ProjectEditor } from '@/components/ProjectEditor';
import { readDb, type ProjectFile } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { resolveProjectFile, formatSize } from '@/lib/storage';
import { renderMarkdownWithToc, type TocItem } from '@/lib/render';

export const dynamic = 'force-dynamic';
const MAX_README_BYTES = 512 * 1024;

function findReadme(files: ProjectFile[], directory = ''): ProjectFile | undefined {
  return files.filter((f) => {
    const parent = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '';
    return parent === directory && /^readme\.(md|markdown)$/i.test(f.name || f.path.split('/').pop() || '');
  }).sort((a, b) => a.path.localeCompare(b.path))[0];
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) notFound();
  const user = await getCurrentUser();
  const canManage = !!user && (user.role === 'admin' || user.id === project.ownerId);
  const readme = findReadme(project.files);
  let html = '';
  let toc: TocItem[] = [];
  if (readme) {
    const abs = resolveProjectFile(id, readme.path);
    if (abs && fs.existsSync(abs) && fs.statSync(abs).size <= MAX_README_BYTES) {
      const rendered = renderMarkdownWithToc(fs.readFileSync(abs, 'utf8'), { projectId: id, baseDir: '' });
      html = rendered.html; toc = rendered.toc;
    }
  }
  const bytes = project.files.reduce((sum, f) => sum + f.size, 0);
  return (
    <>
      <ProjectPageHeader project={project} active="overview" user={user} canManage={canManage} />
      <section className="section pt-6">
        <div className="shell-inner project-layout--rail project-overview">
          <aside className="project-toc" aria-label="项目导航">
            <div className="project-toc__title">项目导航</div>
            <a className="project-toc__link is-active" href="#readme">项目说明</a>
            {toc.map((item) => <a key={item.id} className="project-toc__link project-toc__link--nested" style={{ paddingLeft: 12 + Math.min(item.level, 4) * 12 }} href={`#${item.id}`}>{item.text}</a>)}
            <Link className="project-toc__link" href={`/projects/${id}/video`}>讲解视频</Link>
            <Link className="project-toc__link" href={`/projects/${id}/files`}>项目文件</Link>
            {canManage && <a className="project-toc__link" href="#manage-project">管理此项目</a>}
          </aside>
          <main className="project-main">
            <div className="project-overview__intro">
              <h1 className="project-overview__title">{project.title}</h1>
              <p className="project-overview__description">{project.description || '项目简介待补充。'}</p>
              <div className="tags mt-4">{project.tags.length ? project.tags.map((t) => <span key={t} className="tag">{t}</span>) : <span className="tag">未标签</span>}</div>
            </div>
            {html ? (
              <article className="card readme" id="readme">
                <div className="readme__head"><span className="repo-panel__title"><Icon name="markdown" className="w-4 h-4 inline" /> 项目说明（{readme?.path}）</span><span className="file-meta">{project.files.length} 个文件 · {formatSize(bytes)}</span></div>
                <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
                <div className="readme__foot"><Link className="file-name" href={`/projects/${id}/blob/${readme?.path}`}>查看原始 Markdown</Link></div>
              </article>
            ) : <p className="empty-note">项目尚未提供根目录 README.md。</p>}
            {canManage && user && <div id="manage-project"><ProjectEditor projectId={id} title={project.title} description={project.description} tags={project.tags} cover={project.cover} images={project.files.filter((f) => f.kind === 'image').map((f) => f.path)} files={project.files.map((f) => ({ path: f.path, size: f.size }))} user={user} /></div>}
          </main>
        </div>
      </section>
    </>
  );
}
