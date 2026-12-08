import Link from 'next/link';
import type { GroupDef } from '@/lib/groups';
import { Icon } from '@/components/Icon';

export interface GroupBookCardProps {
  group: GroupDef;
  count: number;
  imageSrc?: string;
}

/** 首页开发组入口：大图卡片，图片与标题承担主要视觉重量。 */
export function GroupBookCard({ group, count, imageSrc }: GroupBookCardProps) {
  return (
    <Link
      href={`/groups/${group.key}`}
      className="group-card group-card--image"
      aria-label={`进入${group.name}`}
      style={{ ['--group-color' as string]: group.color }}
    >
      {imageSrc ? (
        <img className="group-card__image" src={imageSrc} alt="" aria-hidden="true" />
      ) : (
        <span className="group-card__image group-card__image--fallback" aria-hidden="true" />
      )}
      <span className="group-card__copy">
        <span className="group-card__eyebrow">开发组 · {String(count).padStart(2, '0')} 个项目</span>
        <span className="group-card__name">{group.name}</span>
        <span className="group-card__description">{group.desc}</span>
        <span className="group-card__action">查看开发组 <Icon name="arrow" className="w-4 h-4" /></span>
      </span>
    </Link>
  );
}
