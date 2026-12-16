import type { EvidenceGrade } from '../types/data';
import { GRADE_HEX } from '../charts/theme';

interface SourceGradeTagProps {
  grade: EvidenceGrade;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

export function SourceGradeTag({ grade, label, showLabel = true, className = '' }: SourceGradeTagProps) {
  const color = GRADE_HEX[grade] ?? '#64748b';
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium leading-4 ${className}`}
      style={{ backgroundColor: `${color}14`, color, border: `1px solid ${color}40` }}
      title={`${grade} ${label ?? ''}`.trim()}
    >
      <span className="font-mono font-bold">{grade}</span>
      {showLabel && label ? <span className="truncate">{label}</span> : null}
    </span>
  );
}
