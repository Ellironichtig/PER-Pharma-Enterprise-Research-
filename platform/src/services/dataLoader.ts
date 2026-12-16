import type {
  AdvantagesDoc,
  CompanyDoc,
  DataManifest,
  EquipmentDoc,
  MarketDoc,
  ProcessDoc,
  ProductDoc,
  ProjectDoc,
  QualityDoc,
  ResearchData,
  SourcesDoc,
  ValidationIssue,
  VisitDoc,
} from '../types/data';
import { validateResearchData } from './validation';
import { offlineData } from 'virtual:offline-data';

export const DATA_FILES = [
  'project.json',
  'company.json',
  'product.json',
  'process.json',
  'equipment.json',
  'quality.json',
  'market.json',
  'advantages.json',
  'visit.json',
  'sources.json',
] as const;

export function dataUrl(file: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}data/${file}`;
}

export async function fetchJson<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (cause) {
    throw new Error(`无法读取数据文件 ${url}：${cause instanceof Error ? cause.message : String(cause)}`);
  }
  if (!response.ok) {
    throw new Error(`数据文件读取失败（${response.status}）：${url}`);
  }
  try {
    return (await response.json()) as T;
  } catch (cause) {
    throw new Error(`数据文件 JSON 解析失败：${url}（${cause instanceof Error ? cause.message : String(cause)}）`);
  }
}

export interface LoadedData {
  data: ResearchData;
  issues: ValidationIssue[];
}

function acceptData(data: ResearchData): LoadedData {
  const issues = validateResearchData(data);
  const errors = issues.filter((issue) => issue.level === 'error');
  if (errors.length > 0) {
    throw new Error(`数据一致性校验失败：\n${errors.map((issue) => `· ${issue.message}`).join('\n')}`);
  }
  return { data, issues };
}

/**
 * Fetch every research JSON file plus the generated manifest. The original
 * files in data/ are the source of truth; public/data/ is a generated copy.
 * In the offline single-file build the same data is embedded in the bundle
 * (virtual:offline-data), so no fetch (and no local server) is required.
 */
export async function loadResearchData(): Promise<LoadedData> {
  if (offlineData) {
    return acceptData(offlineData);
  }

  const [
    manifest,
    project,
    company,
    product,
    process,
    equipment,
    quality,
    market,
    advantages,
    visit,
    sources,
  ] = await Promise.all([
    fetchJson<DataManifest>(dataUrl('manifest.json')),
    fetchJson<ProjectDoc>(dataUrl('project.json')),
    fetchJson<CompanyDoc>(dataUrl('company.json')),
    fetchJson<ProductDoc>(dataUrl('product.json')),
    fetchJson<ProcessDoc>(dataUrl('process.json')),
    fetchJson<EquipmentDoc>(dataUrl('equipment.json')),
    fetchJson<QualityDoc>(dataUrl('quality.json')),
    fetchJson<MarketDoc>(dataUrl('market.json')),
    fetchJson<AdvantagesDoc>(dataUrl('advantages.json')),
    fetchJson<VisitDoc>(dataUrl('visit.json')),
    fetchJson<SourcesDoc>(dataUrl('sources.json')),
  ]);

  const data: ResearchData = {
    manifest,
    project,
    company,
    product,
    process,
    equipment,
    quality,
    market,
    advantages,
    visit,
    sources,
  };

  return acceptData(data);
}

/** In dev, make sure the generated copy exists so the error message is actionable. */
export function missingDataHint(): string {
  return '请在 platform 目录运行 python3 tools/build_platform_data.py（或 npm run validate）生成 public/data/。';
}
