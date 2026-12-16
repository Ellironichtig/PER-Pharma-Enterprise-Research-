import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  VisitDoc,
} from '../src/types/data';

export const PLATFORM_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PROJECT_ROOT = path.resolve(PLATFORM_ROOT, '..');

/** Load the generated platform JSON bundle (identical to project-root data/*.json). */
export function loadResearchData(): ResearchData {
  const dataDir = path.join(PLATFORM_ROOT, 'public', 'data');
  const read = <T>(filename: string): T =>
    JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf8')) as T;

  return {
    manifest: read<DataManifest>('manifest.json'),
    project: read<ProjectDoc>('project.json'),
    company: read<CompanyDoc>('company.json'),
    product: read<ProductDoc>('product.json'),
    process: read<ProcessDoc>('process.json'),
    equipment: read<EquipmentDoc>('equipment.json'),
    quality: read<QualityDoc>('quality.json'),
    market: read<MarketDoc>('market.json'),
    advantages: read<AdvantagesDoc>('advantages.json'),
    visit: read<VisitDoc>('visit.json'),
    sources: read<SourcesDoc>('sources.json'),
  };
}
