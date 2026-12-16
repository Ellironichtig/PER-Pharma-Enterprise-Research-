import { GRADE_ORDER } from './grades';
import type { JsonObject, ResearchData, ValidationIssue } from '../types/data';

const SOURCE_ID_RE = /[A-G]-\d{2}/g;

function collectIds(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    const matches = value.match(SOURCE_ID_RE);
    if (matches) out.push(...matches);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value as JsonObject)) collectIds(item, out);
  }
}

/**
 * Runtime consistency checks, executed after the JSON files are fetched.
 * None of the counts shown in the UI are hard-coded; these checks only guard
 * structural integrity so the platform never silently displays broken data.
 */
export function validateResearchData(data: ResearchData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const error = (message: string) => issues.push({ level: 'error', message });
  const warning = (message: string) => issues.push({ level: 'warning', message });

  const sources = data.sources?.sources ?? [];
  if (sources.length === 0) error('来源台账为空，无法建立来源追溯。');
  if (!Array.isArray(data.project?.modules) || data.project.modules.length === 0) {
    error('项目元数据缺少研究模块列表。');
  }
  if (!Array.isArray(data.process?.nodes) || data.process.nodes.length === 0) {
    error('生产工艺数据缺少工序节点。');
  }

  const ids = new Set<string>();
  for (const source of sources) {
    if (!source.id) {
      error('来源台账存在缺少 id 的记录。');
      continue;
    }
    if (ids.has(source.id)) error(`来源 ID 重复：${source.id}`);
    ids.add(source.id);
    if (!GRADE_ORDER.includes(source.type)) {
      error(`来源 ${source.id} 的证据等级不合法：${String(source.type)}`);
    }
    for (const field of ['title', 'publisher', 'key_statement', 'credibility'] as const) {
      if (source[field] === undefined || source[field] === null) {
        warning(`来源 ${source.id} 缺少字段：${field}`);
      }
    }
  }

  const docs: Array<[string, unknown]> = [
    ['project', data.project],
    ['company', data.company],
    ['product', data.product],
    ['process', data.process],
    ['equipment', data.equipment],
    ['quality', data.quality],
    ['market', data.market],
    ['advantages', data.advantages],
    ['visit', data.visit],
    ['sources', data.sources],
  ];

  const allRefs = new Set<string>();
  for (const [name, doc] of docs) {
    const refs: string[] = [];
    collectIds(doc, refs);
    for (const ref of refs) {
      allRefs.add(ref);
      if (!ids.has(ref)) {
        error(`模块 ${name} 引用了不存在的来源：${ref}`);
      }
    }
  }

  const moduleRefs = new Set<string>();
  for (const [name, doc] of docs) {
    if (name === 'sources' || name === 'project') continue;
    const refs: string[] = [];
    collectIds(doc, refs);
    for (const ref of refs) moduleRefs.add(ref);
  }
  const unused = [...ids].filter((id) => !moduleRefs.has(id));
  if (unused.length > 0) {
    warning(`有 ${unused.length} 条来源未被模块数据直接引用：${unused.join('、')}`);
  }

  // Process node structure
  const groups = new Set((data.process?.groups ?? []).map((group) => group.id));
  const orders = new Set<number>();
  for (const node of data.process?.nodes ?? []) {
    for (const field of ['id', 'order', 'name', 'purpose', 'inputs', 'outputs', 'equipment', 'parameters', 'cpp', 'cqa', 'qc', 'source_ids'] as const) {
      if (node[field] === undefined || node[field] === null) {
        error(`工艺节点 ${node.id ?? '?'} 缺少字段：${field}`);
      }
    }
    if (orders.has(node.order)) error(`工艺节点顺序重复：${node.order}`);
    orders.add(node.order);
    if (!groups.has(node.group)) error(`工艺节点 ${node.id} 的分组不存在：${node.group}`);
    if (!Array.isArray(node.parameters)) {
      error(`工艺节点 ${node.id} 的 parameters 不是数组。`);
    }
  }

  // Equipment: enterprise-confirmed vs industry-reference must stay separate.
  if (!Array.isArray(data.equipment?.confirmed_equipment) || !Array.isArray(data.equipment?.reference_equipment)) {
    error('设备数据未按“企业公开设备 / 行业参考设备”分开存储。');
  }

  // Source verification counts documented in the ledger must match the flags.
  const humanReview = data.sources?.human_review;
  if (humanReview) {
    const humanCount = sources.filter((source) => source.human_checked === true).length;
    const fieldCount = sources.filter((source) => source.field_checked === true).length;
    if (humanReview.sources_human_checked !== humanCount) {
      error(`sources.human_review 记录的人工复核数 ${humanReview.sources_human_checked} 与实际 ${humanCount} 不一致。`);
    }
    if (humanReview.sources_field_checked !== fieldCount) {
      error(`sources.human_review 记录的现场核实数 ${humanReview.sources_field_checked} 与实际 ${fieldCount} 不一致。`);
    }
  }

  // Manifest consistency
  const manifest = data.manifest;
  if (manifest) {
    if (manifest.source_count !== sources.length) {
      error(`构建清单来源数 ${manifest.source_count} 与来源台账 ${sources.length} 不一致，请重新运行数据构建脚本。`);
    }
    for (const source of sources) {
      if (source.local_file) {
        const entry = manifest.evidence?.[source.id];
        if (!entry) {
          warning(`来源 ${source.id} 有本地证据，但构建清单中没有对应记录；请重新运行数据构建脚本。`);
        }
      }
    }
  } else {
    warning('未读取到数据构建清单 manifest.json。');
  }

  return issues;
}
