import type {
  ConfirmedEquipment,
  EquipmentDoc,
  EvidenceGrade,
  ProcessDoc,
  ProcessNode,
  ProcessParameter,
  ReferenceEquipment,
  SourceRecord,
} from '../types/data';
import { GRADE_ORDER } from './grades';

const SOURCE_ID_RE = /[A-G]-\d{2}/g;

export function sourceIdsFromText(text: string | null | undefined): string[] {
  return [...new Set((text ?? '').match(SOURCE_ID_RE) ?? [])];
}

export type ParameterNature = 'public' | 'patent' | 'gap' | 'unknown';

export interface ParameterAnalysis {
  nature: ParameterNature;
  natureLabel: string;
  sourceIds: string[];
  isGap: boolean;
}

const NATURE_LABEL: Record<ParameterNature, string> = {
  public: '公开资料依据',
  patent: '专利/文献参考',
  gap: '未公开/待核实',
  unknown: '未注明依据',
};

/**
 * Classify what a process parameter value actually represents. This is the
 * same rule used by the parameter table, the node drawer and the CSV export so
 * that a patent example is never presented as a commercial CPP.
 */
export function analyzeParameter(parameter: ProcessParameter): ParameterAnalysis {
  const value = String(parameter.value ?? '');
  const basis = String(parameter.basis ?? '');
  const sourceIds = sourceIdsFromText(basis);
  const hasGapSource = sourceIds.some((id) => id.startsWith('G-'));
  const gapText = /未公开|未取得|待核实|未披露/.test(value);
  const patentText = /专利|实施例|文献/.test(basis) || sourceIds.some((id) => id.startsWith('C-'));
  let nature: ParameterNature;
  if (hasGapSource || gapText) nature = 'gap';
  else if (patentText) nature = 'patent';
  else if (sourceIds.length > 0) nature = 'public';
  else nature = 'unknown';
  return { nature, natureLabel: NATURE_LABEL[nature], sourceIds, isGap: nature === 'gap' };
}

export interface NodeParameterStats {
  total: number;
  publicCount: number;
  patentCount: number;
  gapCount: number;
  unknownCount: number;
  sourceIds: string[];
}

export function summarizeNodeParameters(node: ProcessNode): NodeParameterStats {
  const stats: NodeParameterStats = {
    total: node.parameters.length,
    publicCount: 0,
    patentCount: 0,
    gapCount: 0,
    unknownCount: 0,
    sourceIds: [],
  };
  const ids = new Set<string>();
  for (const parameter of node.parameters) {
    const analysis = analyzeParameter(parameter);
    if (analysis.nature === 'public') stats.publicCount += 1;
    else if (analysis.nature === 'patent') stats.patentCount += 1;
    else if (analysis.nature === 'gap') stats.gapCount += 1;
    else stats.unknownCount += 1;
    analysis.sourceIds.forEach((id) => ids.add(id));
  }
  stats.sourceIds = [...ids];
  return stats;
}

export function summarizeProcess(process: ProcessDoc): {
  nodes: number;
  groups: number;
  parameters: number;
  publicParameters: number;
  patentParameters: number;
  gapParameters: number;
} {
  let parameters = 0;
  let publicParameters = 0;
  let patentParameters = 0;
  let gapParameters = 0;
  for (const node of process.nodes) {
    const stats = summarizeNodeParameters(node);
    parameters += stats.total;
    publicParameters += stats.publicCount;
    patentParameters += stats.patentCount;
    gapParameters += stats.gapCount;
  }
  return {
    nodes: process.nodes.length,
    groups: process.groups.length,
    parameters,
    publicParameters,
    patentParameters,
    gapParameters,
  };
}

// ---------------------------------------------------------------------------
// Equipment ↔ process links
// ---------------------------------------------------------------------------

/**
 * Keywords are copied from the actual free-text `process.nodes[].equipment`
 * values. Matching is intentionally strict (equipment text only) so systems
 * such as MES/PAT are not silently attached to every process node.
 */
const CONFIRMED_EQUIPMENT_KEYWORDS: Record<string, string[]> = {
  'fette-p3200': ['P3200压片机'],
  'fette-multi': ['P3200i', 'P3030'],
  'ima-granulator': ['IMA制粒机'],
  'coaters-abc': ['包衣A、B、C机', '包衣A/B/C机'],
  'uhlmann-blister': ['UPS1070', 'B1880'],
  extraction: ['提取罐', '提取车间'],
  mes: ['MES'],
  'pat-nir': ['PAT', '近红外'],
  'agv-robots': ['AGV', '机械臂', '智能立体仓库', '数字孪生'],
};

/**
 * Industry-reference equipment has no enterprise process mapping in the data.
 * These links are functional explanations derived from each reference item's
 * `relevance` field and are flagged as `reference` so the UI can distinguish
 * them from enterprise equipment.
 */
const REFERENCE_PROCESS_MAP: Record<string, string[]> = {
  'canaan-lhs200': ['granulation'],
  'canaan-fz300': ['granulation', 'drying'],
  'canaan-bgx250': ['coating'],
  'hanlin-gzp32a': ['tableting'],
  'fette-3200i': ['tableting'],
};

const CROSS_CUTTING_KEYWORDS: Record<string, string[]> = {
  mes: ['MES'],
  'pat-nir': ['PAT', '近红外'],
};

export type EquipmentNature = 'enterprise' | 'reference';

export interface EquipmentProcessLink {
  equipmentId: string;
  equipmentName: string;
  nature: EquipmentNature;
  natureLabel: string;
  processNodeIds: string[];
  processNodeNames: string[];
  crossCutting: string[];
  note: string;
}

export function equipmentTextMatches(
  text: string,
  equipment: Pick<ConfirmedEquipment, 'id'> | { id: string },
): boolean {
  const keywords = CONFIRMED_EQUIPMENT_KEYWORDS[equipment.id];
  if (!keywords) return false;
  return keywords.some((keyword) => text.includes(keyword));
}

/** For a process node's equipment text, find the enterprise equipment it names. */
export function confirmedEquipmentForNodeText(
  text: string,
  confirmed: ConfirmedEquipment[],
): ConfirmedEquipment[] {
  return confirmed.filter((equipment) => equipmentTextMatches(text, equipment));
}

export function buildEquipmentLinks(equipment: EquipmentDoc, process: ProcessDoc): EquipmentProcessLink[] {
  const links: EquipmentProcessLink[] = [];

  for (const item of equipment.confirmed_equipment) {
    const nodeIds = process.nodes
      .filter((node) => node.equipment.some((text) => equipmentTextMatches(text, item)))
      .map((node) => node.id);
    const crossNames = process.cross_cutting
      .filter((cross) => (CROSS_CUTTING_KEYWORDS[item.id] ?? []).some((keyword) => cross.name.includes(keyword)))
      .map((cross) => cross.name);
    links.push({
      equipmentId: item.id,
      equipmentName: item.name,
      nature: 'enterprise',
      natureLabel: '企业公开设备',
      processNodeIds: nodeIds,
      processNodeNames: process.nodes.filter((node) => nodeIds.includes(node.id)).map((node) => node.name),
      crossCutting: crossNames,
      note:
        nodeIds.length === 0
          ? crossNames.length > 0
            ? '公开数据只给出跨工序系统范围，未提供逐工序映射。'
            : '公开数据未定位到具体工序（仅到基地/车间或系统层面）。'
          : item.line_note,
    });
  }

  for (const item of equipment.reference_equipment) {
    const nodeIds = REFERENCE_PROCESS_MAP[item.id] ?? [];
    links.push({
      equipmentId: item.id,
      equipmentName: item.name,
      nature: 'reference',
      natureLabel: '行业参考设备',
      processNodeIds: nodeIds,
      processNodeNames: process.nodes.filter((node) => nodeIds.includes(node.id)).map((node) => node.name),
      crossCutting: [],
      note: '按行业参考设备用途对应工序，仅用于专业解释，不代表华润江中实际产线配置。',
    });
  }

  return links;
}

export interface GradeSummary {
  counts: Record<EvidenceGrade, number>;
  total: number;
  missing: string[];
}

export function summarizeGrades(
  sourceIds: string[],
  sourceById: Map<string, SourceRecord>,
): GradeSummary {
  const counts = Object.fromEntries(GRADE_ORDER.map((grade) => [grade, 0])) as Record<EvidenceGrade, number>;
  const missing: string[] = [];
  for (const id of sourceIds) {
    const source = sourceById.get(id);
    if (!source) {
      missing.push(id);
      continue;
    }
    counts[source.type] += 1;
  }
  return { counts, total: sourceIds.length, missing };
}

export function referenceLabel(item: ReferenceEquipment): string {
  return `${item.brand} ${item.model}`;
}
