import { notFound } from 'next/navigation';
import { ProjectPageHeader } from '@/components/ProjectPageHeader';
import { VideoPlayer } from '@/components/VideoPlayer';
import { readDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function findIntroVideo(files: { path: string; kind: string }[]) {
  const videos = files.filter((f) => f.kind === 'video').sort((a, b) => a.path.localeCompare(b.path));
  return videos.find((v) => /讲解|介绍|演示|demo/i.test(v.path)) ?? videos[0];
}

export default async function ProjectVideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) notFound();
  const user = await getCurrentUser();
  const video = findIntroVideo(project.files);
  const canManage = !!user && (user.role === 'admin' || user.id === project.ownerId);
  return (
    <>
      <ProjectPageHeader project={project} active="video" user={user} canManage={canManage} />
      <section className="section pt-6 project-fullscreen">
        <div className="project-subpage project-subpage--wide">
          {video ? <VideoPlayer src={`/api/files/${id}/${video.path}`} title={`${project.title} 讲解视频`} /> : <p className="empty-note">项目还没有上传讲解视频。</p>}
        </div>
      </section>
    </>
  );
}
