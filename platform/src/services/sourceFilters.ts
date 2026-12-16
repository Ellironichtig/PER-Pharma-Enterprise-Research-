import type { EvidenceGrade, SourceRecord } from '../types/data';
import type { SourceIndex } from './sourceIndex';
import { sourceMatchesModule } from './sourceIndex';
import {
  credibilityTier,
  matchesVerification,
  publishedYear,
  type VerificationState,
} from './sourceStats';

export interface SourceFilters {
  moduleId?: string;
  grades: EvidenceGrade[];
  credibility: string[];
  verification: VerificationState[];
  years: string[];
  publishers: string[];
}

export const EMPTY_SOURCE_FILTERS: SourceFilters = {
  grades: [],
  credibility: [],
  verification: [],
  years: [],
  publishers: [],
};

export function normalizeFilters(filters: Partial<SourceFilters> | undefined | null): SourceFilters {
  return {
    moduleId: filters?.moduleId || undefined,
    grades: [...(filters?.grades ?? [])],
    credibility: [...(filters?.credibility ?? [])],
    verification: [...(filters?.verification ?? [])],
    years: [...(filters?.years ?? [])],
    publishers: [...(filters?.publishers ?? [])],
  };
}

/** Number of non-empty filter dimensions (used for the global filter badge). */
export function activeFilterCount(filters: SourceFilters): number {
  let count = 0;
  if (filters.moduleId) count += 1;
  count += filters.grades.length;
  count += filters.credibility.length;
  count += filters.verification.length;
  count += filters.years.length;
  count += filters.publishers.length;
  return count;
}

export function hasAnyFilter(filters: SourceFilters): boolean {
  return activeFilterCount(filters) > 0;
}

/** Filters that apply to source chips across every page (no module / publisher). */
export function matchesSourceForChip(source: SourceRecord, filters: SourceFilters): boolean {
  if (filters.grades.length > 0 && !filters.grades.includes(source.type)) return false;
  if (filters.credibility.length > 0 && !filters.credibility.includes(credibilityTier(source.credibility))) return false;
  if (!matchesVerification(source, filters.verification)) return false;
  if (filters.years.length > 0) {
    const year = publishedYear(source.published) ?? '未注明年份';
    if (!filters.years.includes(year)) return false;
  }
  return true;
}

export function matchesSourceFilters(source: SourceRecord, filters: SourceFilters, index?: SourceIndex): boolean {
  if (!matchesSourceForChip(source, filters)) return false;
  if (filters.publishers.length > 0 && !filters.publishers.includes(source.publisher)) return false;
  if (index && filters.moduleId && !sourceMatchesModule(index, source, filters.moduleId)) return false;
  return true;
}

export function sourceSearchText(source: SourceRecord): string {
  return [
    source.id,
    source.title,
    source.publisher,
    source.type,
    source.type_label,
    source.key_statement,
    source.credibility,
    source.verification_note,
    source.published,
    source.period,
    source.local_file,
  ]
    .join(' ')
    .toLocaleLowerCase();
}

export function filterSourceList(
  sources: SourceRecord[],
  filters: SourceFilters,
  index?: SourceIndex,
  search?: string,
): SourceRecord[] {
  const query = (search ?? '').trim().toLocaleLowerCase();
  return sources.filter((source) => {
    if (!matchesSourceFilters(source, filters, index)) return false;
    if (query && !sourceSearchText(source).includes(query)) return false;
    return true;
  });
}

export function emptyFilters(filters: SourceFilters): boolean {
  return !hasAnyFilter(filters);
}
