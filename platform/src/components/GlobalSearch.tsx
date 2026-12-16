import { useEffect, useMemo, useRef, useState } from 'react';
import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useResearch } from '../services/dataContext';
import { searchItems, type SearchItem } from '../services/search';
import { SourceGradeTag } from './SourceGradeTag';

interface Group {
  label: string;
  items: SearchItem[];
}

function groupHits(items: SearchItem[]): Group[] {
  const groups: Group[] = [];
  for (const item of items) {
    let group = groups.find((entry) => entry.label === item.moduleLabel);
    if (!group) {
      group = { label: item.moduleLabel, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

export function GlobalSearch() {
  const { searchIndex } = useResearch();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(() => searchItems(searchIndex, query, 32), [searchIndex, query]);
  const groups = useMemo(() => groupHits(hits.map((hit) => hit.item)), [hits]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const select = (item: SearchItem) => {
    navigate(item.path);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl">
      <Input
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          if (query.trim()) setOpen(true);
        }}
        onPressEnter={() => {
          if (hits.length > 0) select(hits[0].item);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false);
            (event.target as HTMLInputElement).blur();
          }
        }}
        allowClear
        prefix={<SearchOutlined className="text-muted" />}
        placeholder="搜索企业、药品、工序、工艺参数、设备、来源标题或来源 ID（如 A-01）"
        aria-label="全局搜索"
        className="rounded-lg"
        size="large"
      />
      {open && query.trim() ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[68vh] overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-panel">
          {hits.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-muted">
              未找到匹配结果。可尝试企业名称、药品名称、工序名称、设备或来源 ID。
            </div>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => (
                <div key={group.label}>
                  <div className="px-2 py-1 text-[11px] font-semibold tracking-wide text-muted">{group.label}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => select(item)}
                        className="flex w-full items-start justify-between gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-accent-light"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-ink">{item.title}</div>
                          <div className="mt-0.5 line-clamp-1 text-xs text-muted">{item.subtitle}</div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {item.grade ? <SourceGradeTag grade={item.grade} showLabel={false} /> : null}
                          {item.badge && !item.grade ? (
                            <span className="rounded bg-surfaceAlt px-1.5 py-0.5 text-[10px] text-muted">{item.badge}</span>
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="border-t border-line px-2 pt-2 text-[11px] text-muted">
                共 {hits.length} 条结果 · 回车打开第一条 · 点击结果定位
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
