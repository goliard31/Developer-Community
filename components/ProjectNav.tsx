import Link from 'next/link';
import { Icon } from '@/components/Icon';

export function ProjectNav({ projectId, active }: { projectId: string; active: 'overview' | 'video' | 'files' }) {
  const items = [
    { key: 'overview', label: '项目说明', href: `/projects/${projectId}` },
    { key: 'video', label: '讲解视频', href: `/projects/${projectId}/video` },
    { key: 'files', label: '项目文件', href: `/projects/${projectId}/files` },
  ] as const;
  return (
    <nav className="project-tabs" aria-label="项目页面">
      {items.map((item) => (
        <Link key={item.key} href={item.href} className={item.key === active ? 'project-tabs__item is-active' : 'project-tabs__item'} aria-current={item.key === active ? 'page' : undefined}>
          <Icon name={item.key === 'overview' ? 'markdown' : item.key === 'video' ? 'video' : 'folder'} className="w-4 h-4" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
