import type { ReactNode } from 'react';

interface SectionCardProps {
  id?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function SectionCard({
  id,
  title,
  subtitle,
  extra,
  children,
  className = '',
  bodyClassName = 'p-5',
}: SectionCardProps) {
  return (
    <section id={id} className={`card scroll-mt-24 ${className}`}>
      {title || extra || subtitle ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title ? <h2 className="section-title">{title}</h2> : null}
            {subtitle ? <p className="mt-1 text-xs leading-relaxed text-muted">{subtitle}</p> : null}
          </div>
          {extra ? <div className="flex flex-wrap items-center gap-2">{extra}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
