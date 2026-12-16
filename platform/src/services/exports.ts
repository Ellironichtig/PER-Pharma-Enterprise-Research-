import type {
  ConfirmedEquipment,
  EquipmentDoc,
  ProcessDoc,
  ReferenceEquipment,
  SourceRecord,
} from '../types/data';
import { analyzeParameter, buildEquipmentLinks } from './analysis';
import { citationsForSource, type SourceIndex } from './sourceIndex';
import { credibilityTier } from './sourceStats';
import { toCsv } from '../utils/csv';

export interface ExportFile {
  filename: string;
  content: string;
  rowCount: number;
}

function formatCredibility(source: SourceRecord): string {
  return `${credibilityTier(source.credibility)}（${source.credibility ?? ''}）`;
}

export function buildSourcesCsv(sources: SourceRecord[], index?: SourceIndex): ExportFile {
  const headers = [
    'source_id',
    '证据等级',
    '等级说明',
    '标题',
    '发布机构',
    '发布时间',
    '数据期间',
    '访问日期',
    '可信度（归一化）',
    '可信度（原始）',
    '关键陈述',
    '文件/页面级核对',
    '人工复核',
    '现场核实',
    '引用模块',
    '原始链接',
    '本地证据文件',
    '核对说明',
  ];
  const rows = sources.map((source) => {
    const citations = index ? citationsForSource(index, source.id) : [];
    const moduleLabels = [
      ...new Set(
        citations
          .filter((citation) => citation.moduleId !== 'project' && citation.moduleId !== 'visit')
          .map((citation) => citation.moduleLabel),
      ),
    ];
    return [
      source.id,
      source.type,
      source.type_label,
      source.title,
      source.publisher,
      source.published,
      source.period,
      source.accessed,
      credibilityTier(source.credibility),
      source.credibility,
      source.key_statement,
      source.desk_checked,
      source.human_checked,
      source.field_checked,
      moduleLabels.join('；'),
      source.url,
      source.local_file,
      source.verification_note,
    ];
  });
  return { filename: '来源台账_筛选结果.csv', content: toCsv(headers, rows), rowCount: rows.length };
}

export function buildEquipmentCsv(
  equipment: EquipmentDoc,
  process: ProcessDoc,
): ExportFile {
  const links = buildEquipmentLinks(equipment, process);
  const linkById = new Map(links.map((link) => [link.equipmentId, link]));
  const headers = [
    'equipment_id',
    '设备名称',
    '数据性质',
    '类别',
    '品牌',
    '型号',
    '位置',
    '状态',
    '用途/说明',
    '技术参数/公开证据',
    '关联工序',
    '跨工序系统',
    'source_ids',
    '公开依据/备注',
  ];
  const rows: unknown[][] = [];

  for (const item of equipment.confirmed_equipment as ConfirmedEquipment[]) {
    const link = linkById.get(item.id);
    rows.push([
      item.id,
      item.name,
      '企业公开设备',
      item.category,
      item.brand,
      item.model,
      item.location,
      item.status,
      item.function,
      item.public_evidence,
      link?.processNodeNames.join('；') ?? '',
      link?.crossCutting.join('；') ?? '',
      item.source_ids.join(';'),
      [item.line_note, link?.note].filter(Boolean).join(' '),
    ]);
  }
  for (const item of equipment.reference_equipment as ReferenceEquipment[]) {
    const link = linkById.get(item.id);
    rows.push([
      item.id,
      item.name,
      '行业参考设备（非企业实际配置）',
      '行业参考',
      item.brand,
      item.model,
      '未公开（行业参考）',
      '行业参考',
      item.relevance,
      item.spec,
      link?.processNodeNames.join('；') ?? '',
      '',
      item.source_ids.join(';'),
      '行业参考设备，不得作为华润江中实际设备或运行参数。',
    ]);
  }

  return { filename: '生产设备_企业公开与行业参考.csv', content: toCsv(headers, rows), rowCount: rows.length };
}

export function buildProcessParametersCsv(process: ProcessDoc): ExportFile {
  const headers = [
    '工序顺序',
    'process_id',
    '工序名称',
    '工序分组',
    '参数',
    '数值/描述',
    '依据文本',
    '参数source_ids',
    '数据性质',
    '关键工艺参数（CPP，公开线索）',
    '关键质量属性（CQA，公开线索）',
    '工序source_ids',
    '工序数据缺口说明',
  ];
  const rows: unknown[][] = [];
  const sorted = [...process.nodes].sort((a, b) => a.order - b.order);
  for (const node of sorted) {
    const group = process.groups.find((item) => item.id === node.group)?.name ?? node.group;
    if (node.parameters.length === 0) {
      rows.push([
        node.order,
        node.id,
        node.name,
        group,
        '（未列出参数）',
        '',
        '',
        '',
        '未列出',
        node.cpp.join('；'),
        node.cqa.join('；'),
        node.source_ids.join(';'),
        node.gap,
      ]);
      continue;
    }
    for (const parameter of node.parameters) {
      const analysis = analyzeParameter(parameter);
      rows.push([
        node.order,
        node.id,
        node.name,
        group,
        parameter.label,
        parameter.value,
        parameter.basis ?? '',
        analysis.sourceIds.join(';'),
        analysis.natureLabel,
        node.cpp.join('；'),
        node.cqa.join('；'),
        node.source_ids.join(';'),
        node.gap,
      ]);
    }
  }
  return { filename: '工艺参数清单.csv', content: toCsv(headers, rows), rowCount: rows.length };
}
