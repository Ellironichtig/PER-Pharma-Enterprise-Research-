import type { JsonObject, ModuleId, ModuleMeta, ResearchData, SourceRecord } from '../types/data';

/**
 * A single place where a source_id occurs in the research data.
 * `path` is the JSON path (with array indexes), and `recordLabel` is the
 * nearest human-readable record (process node, equipment, quality element…).
 */
export interface SourceCitation {
  key: string;
  sourceId: string;
  moduleId: ModuleId | 'project' | 'visit';
  moduleLabel: string;
  recordId: string;
  recordLabel: string;
  recordPath: string;
  fieldPath: string;
  fieldLabel: string;
  fieldValue: string;
}

export interface SourceIndex {
  bySource: Map<string, SourceCitation[]>;
  /** number of distinct sources cited by each module (including text mentions) */
  byModule: Map<string, number>;
  /** source IDs cited by each module, for fast module filtering */
  moduleSourceSets: Map<string, Set<string>>;
  totalCitations: number;
  citedSourceIds: Set<string>;
}

const SOURCE_ID_RE = /[A-G]-\d{2}/g;

const FIELD_LABELS: Record<string, string> = {
  source_ids: '来源标识',
  evidence: '证据来源',
  source: '来源',
  basis: '参数依据',
  verification: '核实说明',
  verification_note: '核对说明',
  public_evidence: '公开证据',
  key_statement: '关键陈述',
  key_findings: '主要发现',
  unresolved: '未决问题',
  analysis: '分析说明',
  gap: '数据缺口',
  note: '备注',
  notes: '备注',
  scope: '范围',
  relevance: '相关性',
  relevance_note: '相关性说明',
  judgment: '判断',
  caveat: '限制说明',
  authority: '发布机构',
  finding: '核对发现',
  cannot_conclude: '不能下的结论',
  stage2_note: '阶段2说明',
  stage4_note: '阶段4说明',
  stage5_note: '阶段5说明',
  stage6_note: '阶段6说明',
  source_note: '来源说明',
  status_note: '状态说明',
  content: '内容',
  criterion: '标准',
  rationale: '依据',
  method: '方法',
  summary: '摘要',
  description: '描述',
  role: '作用',
  use: '用途',
  limit: '限度',
  control: '控制',
  process_link: '工序关联',
  scope_note: '范围说明',
  verification_status: '核实状态',
  condition: '条件',
  requirement: '要求',
  response: '回应',
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

function clip(text: string, max = 120): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

function extractIds(text: string): string[] {
  return text.match(SOURCE_ID_RE) ?? [];
}

function isStructuredField(key: string): boolean {
  return key === 'source_ids' || key === 'evidence' || key === 'source';
}

interface RecordContext {
  recordId: string;
  recordLabel: string;
  recordPath: string;
}

function identifyRecord(value: JsonObject, path: string, parent: RecordContext, moduleLabel: string): RecordContext {
  const obj = value;
  if (typeof obj.id === 'string' || typeof obj.id === 'number') {
    const id = String(obj.id);
    const label = obj.name ?? obj.title ?? obj.element ?? obj.process ?? id;
    return { recordId: id, recordLabel: String(label), recordPath: path };
  }
  if (typeof obj.element === 'string') {
    return { recordId: obj.element, recordLabel: obj.element, recordPath: path };
  }
  if (typeof obj.process === 'string') {
    return { recordId: obj.process, recordLabel: obj.process, recordPath: path };
  }
  if (typeof obj.name === 'string') {
    return { recordId: obj.name, recordLabel: obj.name, recordPath: path };
  }
  if (typeof obj.segment === 'string') {
    return { recordId: obj.segment, recordLabel: obj.segment, recordPath: path };
  }
  if (typeof obj.label === 'string' && (obj.number || obj.scope || obj.authority)) {
    return { recordId: obj.label, recordLabel: obj.label, recordPath: path };
  }
  if (obj.year !== undefined && typeof obj.event === 'string') {
    return {
      recordId: String(obj.year),
      recordLabel: `${obj.year} 年 · ${clip(obj.event, 30)}`,
      recordPath: path,
    };
  }
  if (obj.year !== undefined && typeof obj.revenue === 'number') {
    return { recordId: String(obj.year), recordLabel: `${obj.year} 年`, recordPath: path };
  }
  if (typeof obj.approval_number === 'string' && typeof obj.spec === 'string') {
    return {
      recordId: obj.approval_number,
      recordLabel: `${obj.approval_number} · ${obj.spec}`,
      recordPath: path,
    };
  }
  if (typeof obj.spec === 'string' && typeof obj.sugar === 'string') {
    return {
      recordId: obj.spec,
      recordLabel: `${obj.spec}（${obj.sugar}）`,
      recordPath: path,
    };
  }
  if (parent.recordLabel) return parent;
  return { recordId: '', recordLabel: moduleLabel, recordPath: '' };
}

function addCitation(
  citations: SourceCitation[],
  sourceId: string,
  ctx: {
    moduleId: ModuleId | 'project' | 'visit';
    moduleLabel: string;
    record: RecordContext;
    fieldPath: string;
    fieldKey: string;
    fieldValue: string;
  },
): void {
  citations.push({
    key: `${ctx.moduleId}|${ctx.record.recordPath}|${ctx.fieldPath}|${sourceId}`,
    sourceId,
    moduleId: ctx.moduleId,
    moduleLabel: ctx.moduleLabel,
    recordId: ctx.record.recordId,
    recordLabel: ctx.record.recordLabel || ctx.moduleLabel,
    recordPath: ctx.record.recordPath,
    fieldPath: ctx.fieldPath,
    fieldLabel: fieldLabel(ctx.fieldKey),
    fieldValue: ctx.fieldValue,
  });
}

/**
 * Walk one module document and collect every source_id occurrence:
 * structured fields (`source_ids`, `evidence`, `source`) and IDs mentioned in
 * free text (e.g. `basis`, `verification`, `analysis`).
 */
function walk(
  value: unknown,
  ctx: {
    moduleId: ModuleId | 'project' | 'visit';
    moduleLabel: string;
    record: RecordContext;
  },
  path: string,
  key: string,
  pathParts: string[],
  out: SourceCitation[],
): void {
  if (typeof value === 'string') {
    if (isStructuredField(key)) {
      for (const id of extractIds(value)) {
        addCitation(out, id, {
          ...ctx,
          record: ctx.record,
          fieldPath: path,
          fieldKey: key,
          fieldValue: value,
        });
      }
    } else {
      for (const id of extractIds(value)) {
        addCitation(out, id, {
          ...ctx,
          fieldPath: path,
          fieldKey: key,
          fieldValue: value,
        });
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      const itemPath = `${path}[${index}]`;
      if (typeof item === 'string') {
        if (isStructuredField(key)) {
          for (const id of extractIds(item)) {
            addCitation(out, id, {
              ...ctx,
              fieldPath: itemPath,
              fieldKey: key,
              fieldValue: item,
            });
          }
        } else {
          for (const id of extractIds(item)) {
            addCitation(out, id, {
              ...ctx,
              fieldPath: itemPath,
              fieldKey: key,
              fieldValue: item,
            });
          }
        }
      } else {
        walk(item, ctx, itemPath, key, pathParts, out);
      }
    });
    return;
  }
  if (value && typeof value === 'object') {
    const obj = value as JsonObject;
    const record = identifyRecord(obj, path, ctx.record, ctx.moduleLabel);
    for (const [childKey, childValue] of Object.entries(obj)) {
      const childPath = path ? `${path}.${childKey}` : childKey;
      walk(childValue, { ...ctx, record }, childPath, childKey, [...pathParts, childKey], out);
    }
  }
}

const MODULE_DOC_KEYS: Array<{
  key: keyof Pick<ResearchData, 'project' | 'company' | 'product' | 'process' | 'equipment' | 'quality' | 'market' | 'advantages' | 'visit'>;
  moduleId: ModuleId | 'project' | 'visit';
}> = [
  { key: 'project', moduleId: 'project' },
  { key: 'company', moduleId: 'overview' },
  { key: 'product', moduleId: 'product' },
  { key: 'process', moduleId: 'process' },
  { key: 'equipment', moduleId: 'equipment' },
  { key: 'quality', moduleId: 'quality' },
  { key: 'market', moduleId: 'data' },
  { key: 'advantages', moduleId: 'advantage' },
  { key: 'visit', moduleId: 'visit' },
];

export function buildSourceIndex(data: ResearchData): SourceIndex {
  const modules: ModuleMeta[] = data.project.modules;
  const labelFor = (id: string): string => {
    if (id === 'project') return '项目总览';
    if (id === 'visit') return '实地走访方案';
    return modules.find((module) => module.id === id)?.label ?? id;
  };

  const citations: SourceCitation[] = [];
  for (const { key, moduleId } of MODULE_DOC_KEYS) {
    const doc = data[key];
    if (!doc) continue;
    walk(
      doc,
      {
        moduleId,
        moduleLabel: labelFor(moduleId),
        record: { recordId: '', recordLabel: labelFor(moduleId), recordPath: '' },
      },
      key,
      key,
      [key],
      citations,
    );
  }

  // De-duplicate identical citations (same source at the same JSON field).
  const seen = new Set<string>();
  const unique = citations.filter((citation) => {
    if (seen.has(citation.key)) return false;
    seen.add(citation.key);
    return true;
  });

  const bySource = new Map<string, SourceCitation[]>();
  for (const citation of unique) {
    const list = bySource.get(citation.sourceId);
    if (list) list.push(citation);
    else bySource.set(citation.sourceId, [citation]);
  }

  const moduleSourceSets = new Map<string, Set<string>>();
  for (const module of modules) moduleSourceSets.set(module.id, new Set());
  for (const citation of unique) {
    if (citation.moduleId === 'project' || citation.moduleId === 'visit') continue;
    moduleSourceSets.get(citation.moduleId)?.add(citation.sourceId);
  }
  // The source ledger (module H) contains every source by definition.
  moduleSourceSets.set('sources', new Set(data.sources.sources.map((source) => source.id)));

  const byModule = new Map<string, number>();
  for (const [moduleId, set] of moduleSourceSets) byModule.set(moduleId, set.size);

  return {
    bySource,
    byModule,
    moduleSourceSets,
    totalCitations: unique.length,
    citedSourceIds: new Set(bySource.keys()),
  };
}

export function citationsForSource(index: SourceIndex, sourceId: string): SourceCitation[] {
  return index.bySource.get(sourceId) ?? [];
}

export function sourceMatchesModule(index: SourceIndex, source: SourceRecord, moduleId: string | undefined): boolean {
  if (!moduleId) return true;
  if (moduleId === 'sources') return true;
  return index.moduleSourceSets.get(moduleId)?.has(source.id) ?? false;
}

/** Group citations by module and record for the reverse-traceability drawer. */
export interface CitationGroup {
  moduleId: string;
  moduleLabel: string;
  records: {
    recordLabel: string;
    recordId: string;
    recordPath: string;
    fields: SourceCitation[];
  }[];
  count: number;
}

export function groupCitations(citations: SourceCitation[]): CitationGroup[] {
  const groups = new Map<string, CitationGroup>();
  for (const citation of citations) {
    let group = groups.get(citation.moduleId);
    if (!group) {
      group = { moduleId: citation.moduleId, moduleLabel: citation.moduleLabel, records: [], count: 0 };
      groups.set(citation.moduleId, group);
    }
    group.count += 1;
    let record = group.records.find((item) => item.recordPath === citation.recordPath && item.recordLabel === citation.recordLabel);
    if (!record) {
      record = {
        recordLabel: citation.recordLabel,
        recordId: citation.recordId,
        recordPath: citation.recordPath,
        fields: [],
      };
      group.records.push(record);
    }
    record.fields.push(citation);
  }
  return [...groups.values()];
}
