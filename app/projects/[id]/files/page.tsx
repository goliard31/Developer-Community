import { notFound } from 'next/navigation';
import fs from 'node:fs';
import { ProjectPageHeader } from '@/components/ProjectPageHeader';
import { FileBrowser } from '@/components/FileBrowser';
import { readDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { resolveProjectFile } from '@/lib/storage';
import { renderMarkdown } from '@/lib/render';

export const dynamic = 'force-dynamic';

function findDirectoryReadmes(projectId: string, files: { path: string; name: string }[]) {
  const result: Record<string, { path: string; html: string }> = {};
  for (const file of files) {
    const filename = file.name || file.path.split('/').pop() || '';
    if (!['readme.md', 'readme.markdown'].includes(filename.toLowerCase())) continue;
    const dir = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : '';
    const abs = resolveProjectFile(projectId, file.path);
    if (!abs || !fs.existsSync(abs) || fs.statSync(abs).size > 512 * 1024) continue;
    result[dir] = { path: file.path, html: renderMarkdown(fs.readFileSync(abs, 'utf8'), { projectId, baseDir: dir }) };
  }
  return result;
}

export default async function ProjectFilesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ dir?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) notFound();
  const user = await getCurrentUser();
  const canManage = !!user && (user.role === 'admin' || user.id === project.ownerId);
  const initialDir = typeof query.dir === 'string' ? query.dir.replace(/^\/+|\/+$/g, '') : '';
  return (
    <>
      <ProjectPageHeader project={project} active="files" user={user} canManage={canManage} />
      <section className="section pt-6 project-fullscreen">
        <div className="project-subpage project-subpage--wide">
          <FileBrowser projectId={id} initialDir={initialDir} files={project.files.map((f) => ({ path: f.path, name: f.name, size: f.size, kind: f.kind, uploadedAt: f.uploadedAt }))} canManage={canManage} readmes={findDirectoryReadmes(id, project.files)} />
        </div>
      </section>
    </>
  );
}
