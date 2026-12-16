import type { ReactNode } from 'react';

interface NoteProps {
  children: ReactNode;
  tone?: 'info' | 'warn' | 'danger' | 'muted';
  className?: string;
  title?: ReactNode;
}

const tones = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  warn: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-red-200 bg-red-50 text-red-900',
  muted: 'border-line bg-surfaceAlt text-muted',
};

export function Note({ children, tone = 'muted', className = '', title }: NoteProps) {
  return (
    <div className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${tones[tone]} ${className}`}>
      {title ? <div className="mb-1 font-semibold">{title}</div> : null}
      {children}
    </div>
  );
}
