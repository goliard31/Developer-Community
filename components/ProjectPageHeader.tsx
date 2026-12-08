import Link from 'next/link';
import { ProjectNav } from '@/components/ProjectNav';
import { ProjectActions } from '@/components/ProjectActions';
import type { Project } from '@/lib/db';
import type { PublicUser } from '@/lib/db';
import { getGroup, isGroupKey } from '@/lib/groups';

export function ProjectPageHeader({ project, active, user, canManage }: { project: Project; active: 'overview' | 'video' | 'files'; user: PublicUser | null; canManage: boolean }) {
  const group = getGroup(project.group);
  const updatedAt = new Date(project.updatedAt).toLocaleString('zh-CN');
  return (
    <section className="project-page-head">
      <div className="shell-inner">
        <nav className="breadcrumb breadcrumb--doc" aria-label="面包屑">
          <Link href="/">首页</Link><span className="breadcrumb__sep">›</span>
          {isGroupKey(project.group) ? <Link href={`/groups/${project.group}`}>{group?.name}</Link> : <span>{project.group}</span>}
          <span className="breadcrumb__sep">›</span><span className="breadcrumb__current">{project.title}</span>
        </nav>
        <div className="project-page-head__row">
          <div>
            <h1 className="doc-title">{project.title}</h1>
            <p className="doc-meta">{project.ownerName}<span className="doc-meta__sep">·</span>{project.files.length} 个文件<span className="doc-meta__sep">·</span>更新于 {updatedAt}</p>
          </div>
          {canManage && user && <ProjectActions projectId={project.id} title={project.title} pinned={project.pinned} user={user} />}
        </div>
        <ProjectNav projectId={project.id} active={active} />
      </div>
    </section>
  );
}
