import type { ReactNode } from 'react';

type Tone = 'default' | 'accent' | 'ok' | 'warn' | 'danger' | 'info';

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  badge?: string;
  onClick?: () => void;
}

const toneClass: Record<Tone, string> = {
  default: 'border-line',
  accent: 'border-accent/40',
  ok: 'border-emerald-200',
  warn: 'border-amber-200',
  danger: 'border-red-200',
  info: 'border-sky-200',
};

const valueTone: Record<Tone, string> = {
  default: 'text-ink',
  accent: 'text-accent-dark',
  ok: 'text-emerald-700',
  warn: 'text-amber-700',
  danger: 'text-red-700',
  info: 'text-sky-700',
};

export function KpiCard({ label, value, hint, tone = 'default', icon, badge, onClick }: KpiCardProps) {
  const interactive = Boolean(onClick);
  return (
    <div
      className={`card ${toneClass[tone]} px-4 py-3.5 ${interactive ? 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg' : ''}`}
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="kpi-label">{label}</div>
          <div className={`mt-1.5 text-2xl font-semibold leading-none tracking-tight ${valueTone[tone]}`}>{value}</div>
        </div>
        {icon ? <div className="text-lg text-muted opacity-80">{icon}</div> : null}
      </div>
      {badge || hint ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs leading-relaxed text-muted">
          {badge ? (
            <span className="rounded bg-surfaceAlt px-1.5 py-0.5 font-medium text-ink/70">{badge}</span>
          ) : null}
          {hint ? <span>{hint}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
