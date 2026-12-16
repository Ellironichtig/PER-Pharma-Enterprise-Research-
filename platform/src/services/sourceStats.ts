import { GRADE_ORDER } from './grades';
import type { EvidenceGrade, SourceRecord } from '../types/data';

export const CREDIBILITY_TIERS = ['高', '中高', '中', '中低', '低', '不适用', '未注明'] as const;
export type CredibilityTier = (typeof CREDIBILITY_TIERS)[number];

export type VerificationState =
  | 'desk-checked'
  | 'desk-unchecked'
  | 'human-checked'
  | 'human-unchecked'
  | 'field-checked'
  | 'field-unchecked';

export const VERIFICATION_OPTIONS: { value: VerificationState; label: string }[] = [
  { value: 'desk-checked', label: '文件/页面级已核对' },
  { value: 'desk-unchecked', label: '未做页面级核对' },
  { value: 'human-checked', label: '人工已复核' },
  { value: 'human-unchecked', label: '未人工复核' },
  { value: 'field-checked', label: '现场已核实' },
  { value: 'field-unchecked', label: '现场未核实' },
];

export interface SourceStats {
  total: number;
  byType: Record<EvidenceGrade, number>;
  deskChecked: number;
  deskUnchecked: number;
  humanChecked: number;
  humanUnchecked: number;
  fieldChecked: number;
  fieldUnchecked: number;
  withLocalFile: number;
  withoutLocalFile: number;
  gapCount: number;
  publisherCount: number;
  yearCount: number;
}

/**
 * Normalize the free-text `credibility` field into filterable tiers.
 * The original text is always preserved for display in the detail drawer.
 */
export function credibilityTier(raw: string | null | undefined): CredibilityTier {
  const text = (raw ?? '').trim();
  if (!text) return '未注明';
  if (text.startsWith('不适用')) return '不适用';
  if (text.startsWith('低至中')) return '中低';
  if (text.startsWith('中低') || text.startsWith('低')) return '低' === text[0] ? '低' : '中低';
  if (text.startsWith('中高')) return '中高';
  if (text.startsWith('高')) return '高';
  if (text.startsWith('中')) return '中';
  return '未注明';
}

/** Extract the first four-digit year from a free-text date field. */
export function publishedYear(raw: string | null | undefined): string | null {
  const match = /(19|20)\d{2}/.exec(raw ?? '');
  return match ? match[0] : null;
}

export function collectYears(sources: SourceRecord[]): string[] {
  const years = new Set<string>();
  for (const source of sources) {
    const year = publishedYear(source.published);
    if (year) years.add(year);
  }
  return [...years].sort((a, b) => b.localeCompare(a));
}

export function verificationLabel(source: SourceRecord): string[] {
  return [
    source.desk_checked ? '文件/页面级已核对' : '未做页面级核对',
    source.human_checked ? '人工已复核' : '未人工复核',
    source.field_checked ? '现场已核实' : '现场未核实',
  ];
}

export function matchesVerification(source: SourceRecord, states: VerificationState[]): boolean {
  if (states.length === 0) return true;
  // Verification dimensions are different checks, so multiple selections are
  // combined with AND (the label in the UI says so explicitly).
  return states.every((state) => {
    switch (state) {
      case 'desk-checked':
        return source.desk_checked === true;
      case 'desk-unchecked':
        return source.desk_checked !== true;
      case 'human-checked':
        return source.human_checked === true;
      case 'human-unchecked':
        return source.human_checked !== true;
      case 'field-checked':
        return source.field_checked === true;
      case 'field-unchecked':
        return source.field_checked !== true;
      default:
        return true;
    }
  });
}

export function computeSourceStats(sources: SourceRecord[], gaps: string[]): SourceStats {
  const byType = Object.fromEntries(GRADE_ORDER.map((grade) => [grade, 0])) as Record<EvidenceGrade, number>;
  for (const source of sources) {
    if (source.type in byType) byType[source.type] += 1;
  }
  const deskChecked = sources.filter((source) => source.desk_checked === true).length;
  const humanChecked = sources.filter((source) => source.human_checked === true).length;
  const fieldChecked = sources.filter((source) => source.field_checked === true).length;
  const withLocalFile = sources.filter((source) => Boolean(source.local_file)).length;
  const years = new Set(sources.map((source) => publishedYear(source.published)).filter(Boolean));
  return {
    total: sources.length,
    byType,
    deskChecked,
    deskUnchecked: sources.length - deskChecked,
    humanChecked,
    humanUnchecked: sources.length - humanChecked,
    fieldChecked,
    fieldUnchecked: sources.length - fieldChecked,
    withLocalFile,
    withoutLocalFile: sources.length - withLocalFile,
    gapCount: gaps.length,
    publisherCount: new Set(sources.map((source) => source.publisher).filter(Boolean)).size,
    yearCount: years.size,
  };
}
