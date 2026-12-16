import type { ReactNode } from 'react';

interface PageHeaderProps {
  kicker?: ReactNode;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ kicker, title, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {kicker ? <div className="mb-1 text-xs font-medium tracking-wide text-accent-dark">{kicker}</div> : null}
        <h1 className="page-title">{title}</h1>
        {description ? <p className="page-subtitle mt-2 max-w-4xl">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
