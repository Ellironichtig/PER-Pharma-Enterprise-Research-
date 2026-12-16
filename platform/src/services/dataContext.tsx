import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  EvidenceGrade,
  ModuleMeta,
  ResearchData,
  SourceRecord,
  ValidationIssue,
} from '../types/data';
import { missingDataHint, loadResearchData } from './dataLoader';
import { parseGradeMeta, type GradeMeta } from './grades';
import { computeSourceStats, type SourceStats } from './sourceStats';
import { buildSourceIndex, type SourceIndex } from './sourceIndex';
import { buildSearchIndex, type SearchItem } from './search';

export interface ResearchDerived {
  sourceById: Map<string, SourceRecord>;
  sourceStats: SourceStats;
  sourceIndex: SourceIndex;
  gradeMeta: GradeMeta[];
  gradeByCode: Record<EvidenceGrade, GradeMeta>;
  moduleById: Map<string, ModuleMeta>;
  searchIndex: SearchItem[];
}

export interface ResearchBundle extends ResearchDerived {
  data: ResearchData;
}

interface ResearchState {
  data: ResearchData | null;
  derived: ResearchDerived | null;
  loading: boolean;
  error: string | null;
  issues: ValidationIssue[];
  reload: () => void;
}

const ResearchContext = createContext<ResearchState | null>(null);

export function ResearchProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ResearchData | null>(null);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadResearchData()
      .then(({ data: loaded, issues: foundIssues }) => {
        if (cancelled) return;
        setData(loaded);
        setIssues(foundIssues);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setData(null);
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(`${message}\n${missingDataHint()}`);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const derived = useMemo<ResearchDerived | null>(() => {
    if (!data) return null;
    const gradeMeta = parseGradeMeta(data.project.data_policy ?? []);
    const gradeByCode = Object.fromEntries(gradeMeta.map((meta) => [meta.grade, meta])) as Record<
      EvidenceGrade,
      GradeMeta
    >;
    return {
      sourceById: new Map(data.sources.sources.map((source) => [source.id, source])),
      sourceStats: computeSourceStats(data.sources.sources, data.sources.gaps ?? []),
      sourceIndex: buildSourceIndex(data),
      gradeMeta,
      gradeByCode,
      moduleById: new Map((data.project.modules ?? []).map((module) => [module.id, module])),
      searchIndex: buildSearchIndex(data),
    };
  }, [data]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  const value = useMemo<ResearchState>(
    () => ({ data, derived, loading, error, issues, reload }),
    [data, derived, loading, error, issues, reload],
  );

  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>;
}

export function useResearchState(): ResearchState {
  const context = useContext(ResearchContext);
  if (!context) throw new Error('useResearchState 必须在 ResearchProvider 内使用。');
  return context;
}

export function useResearch(): ResearchBundle {
  const state = useResearchState();
  if (!state.data || !state.derived) {
    throw new Error('研究数据尚未加载完成。');
  }
  return { data: state.data, ...state.derived };
}
