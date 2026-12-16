import { useMemo, useState } from 'react';
import { useResearch } from '../services/dataContext';
import { useGlobalFilters } from '../services/globalFilters';
import { useSourceDrawer } from '../services/sourceDrawerContext';
import { GRADE_HEX } from '../charts/theme';

interface SourceChipsProps {
  ids: string[];
  max?: number;
  label?: string;
  className?: string;
  emptyText?: string;
}

/**
 * The only component that renders source_id chips. Chips open the global
 * source detail drawer and respect the global evidence filters.
 */
export function SourceChips({ ids, max = 8, label, className = '', emptyText = '未标注来源' }: SourceChipsProps) {
  const { sourceById, gradeByCode } = useResearch();
  const { openSource } = useSourceDrawer();
  const { hasFilters, matchesSource, clearFilters } = useGlobalFilters();
  const [expanded, setExpanded] = useState(false);

  const uniqueIds = useMemo(() => [...new Set(ids.filter(Boolean))], [ids]);
  const filtered = useMemo(
    () =>
      uniqueIds.filter((id) => {
        const source = sourceById.get(id);
        return source ? matchesSource(source) : true;
      }),
    [uniqueIds, sourceById, matchesSource],
  );

  if (uniqueIds.length === 0) {
    return <span className="text-xs text-muted">{emptyText}</span>;
  }

  const shown = expanded ? filtered : filtered.slice(0, max);
  const hiddenByFilter = uniqueIds.length - filtered.length;
  const hiddenByMax = filtered.length - shown.length;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {label ? <span className="mr-1 text-[11px] text-muted">{label}</span> : null}
      {shown.map((id) => {
        const source = sourceById.get(id);
        const grade = source?.type;
        const color = grade ? GRADE_HEX[grade] : '#64748b';
        const meta = grade ? gradeByCode[grade] : undefined;
        return (
          <button
            key={id}
            type="button"
            onClick={() => openSource(id)}
            title={source ? `${id}｜${meta?.label ?? source.type_label}｜${source.title}` : `${id}（未找到来源）`}
            className="source-chip"
            style={{
              color,
              backgroundColor: `${color}12`,
              borderColor: `${color}55`,
            }}
          >
            <span className="font-mono font-semibold">{id}</span>
            {source ? <span className="max-w-[7.5rem] truncate text-[10px] opacity-80">{meta?.label ?? source.type_label}</span> : null}
          </button>
        );
      })}
      {hiddenByMax > 0 ? (
        <button
          type="button"
          className="rounded border border-line bg-surfaceAlt px-1.5 py-0.5 text-[11px] text-muted hover:border-accent/50 hover:text-accent-dark"
          onClick={() => setExpanded(true)}
        >
          +{hiddenByMax}
        </button>
      ) : null}
      {expanded && filtered.length > max ? (
        <button
          type="button"
          className="text-[11px] text-accent-dark hover:underline"
          onClick={() => setExpanded(false)}
        >
          收起
        </button>
      ) : null}
      {hiddenByFilter > 0 ? (
        <span className="text-[11px] text-amber-700">
          已按全局筛选隐藏 {hiddenByFilter} 条
          {hasFilters ? (
            <button type="button" className="ml-1 text-accent-dark underline" onClick={clearFilters}>
              清除筛选
            </button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
