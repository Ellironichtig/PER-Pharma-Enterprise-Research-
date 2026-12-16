import type { ReactNode } from 'react';

interface BulletListProps {
  items: ReactNode[];
  empty?: ReactNode;
  className?: string;
  tone?: 'default' | 'muted' | 'danger';
}

const toneClass = {
  default: 'text-ink',
  muted: 'text-muted',
  danger: 'text-amber-800',
};

export function BulletList({ items, empty = '暂无公开数据', className = '', tone = 'default' }: BulletListProps) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className={`space-y-1.5 text-sm leading-relaxed ${toneClass[tone]} ${className}`}>
      {items.map((item, index) => (
        <li key={index} className="flex gap-2">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/60" aria-hidden="true" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
