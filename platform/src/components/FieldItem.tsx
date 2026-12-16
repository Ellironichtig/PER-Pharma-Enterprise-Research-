import type { ReactNode } from 'react';

interface FieldItemProps {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  mono?: boolean;
}

export function FieldItem({ label, value, note, mono }: FieldItemProps) {
  return (
    <div>
      <div className="kpi-label">{label}</div>
      <div className={`mt-1 break-words text-sm leading-relaxed text-ink ${mono ? 'font-mono' : ''}`}>
        {value === null || value === undefined || value === '' ? <span className="text-muted">未注明</span> : value}
      </div>
      {note ? <div className="mt-1 text-[11px] leading-relaxed text-muted">{note}</div> : null}
    </div>
  );
}
