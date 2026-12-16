import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface SourceDrawerContextValue {
  sourceId: string | null;
  openSource: (id: string) => void;
  closeSource: () => void;
}

const SourceDrawerContext = createContext<SourceDrawerContextValue | null>(null);

export function SourceDrawerProvider({ children }: { children: ReactNode }) {
  const [sourceId, setSourceId] = useState<string | null>(null);
  const openSource = useCallback((id: string) => setSourceId(id), []);
  const closeSource = useCallback(() => setSourceId(null), []);
  const value = useMemo(
    () => ({ sourceId, openSource, closeSource }),
    [sourceId, openSource, closeSource],
  );
  return <SourceDrawerContext.Provider value={value}>{children}</SourceDrawerContext.Provider>;
}

export function useSourceDrawer(): SourceDrawerContextValue {
  const context = useContext(SourceDrawerContext);
  if (!context) throw new Error('useSourceDrawer 必须在 SourceDrawerProvider 内使用。');
  return context;
}
