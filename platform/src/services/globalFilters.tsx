import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { SourceRecord } from '../types/data';
import {
  activeFilterCount,
  EMPTY_SOURCE_FILTERS,
  matchesSourceForChip,
  normalizeFilters,
  type SourceFilters,
} from './sourceFilters';

interface GlobalFilterContextValue {
  filters: SourceFilters;
  setFilters: (filters: Partial<SourceFilters>) => void;
  clearFilters: () => void;
  activeCount: number;
  hasFilters: boolean;
  matchesSource: (source: SourceRecord) => boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const GlobalFilterContext = createContext<GlobalFilterContextValue | null>(null);

export function GlobalFilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFiltersState] = useState<SourceFilters>(() => normalizeFilters(EMPTY_SOURCE_FILTERS));
  const [drawerOpen, setDrawerOpen] = useState(false);

  const setFilters = useCallback((next: Partial<SourceFilters>) => {
    setFiltersState(normalizeFilters(next));
  }, []);
  const clearFilters = useCallback(() => {
    setFiltersState(normalizeFilters(EMPTY_SOURCE_FILTERS));
  }, []);
  const activeCount = activeFilterCount(filters);
  const matchesSource = useCallback((source: SourceRecord) => matchesSourceForChip(source, filters), [filters]);

  const value = useMemo<GlobalFilterContextValue>(
    () => ({
      filters,
      setFilters,
      clearFilters,
      activeCount,
      hasFilters: activeCount > 0,
      matchesSource,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [filters, setFilters, clearFilters, activeCount, matchesSource, drawerOpen],
  );

  return <GlobalFilterContext.Provider value={value}>{children}</GlobalFilterContext.Provider>;
}

export function useGlobalFilters(): GlobalFilterContextValue {
  const context = useContext(GlobalFilterContext);
  if (!context) throw new Error('useGlobalFilters 必须在 GlobalFilterProvider 内使用。');
  return context;
}
