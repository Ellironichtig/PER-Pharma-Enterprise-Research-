import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadResearchData, PLATFORM_ROOT, PROJECT_ROOT } from './load-data';
import {
  analyzeParameter,
  buildEquipmentLinks,
  confirmedEquipmentForNodeText,
  summarizeNodeParameters,
  summarizeProcess,
} from '../src/services/analysis';
import { validateResearchData } from '../src/services/validation';
import { parseGradeMeta } from '../src/services/grades';
import {
  collectYears,
  computeSourceStats,
  credibilityTier,
  publishedYear,
} from '../src/services/sourceStats';
import { buildSourceIndex, citationsForSource, groupCitations } from '../src/services/sourceIndex';
import { citationPath } from '../src/services/citationLinks';
import {
  EMPTY_SOURCE_FILTERS,
  filterSourceList,
  matchesSourceForChip,
  normalizeFilters,
} from '../src/services/sourceFilters';
import { buildSearchIndex, searchItems } from '../src/services/search';
import {
  buildEquipmentCsv,
  buildProcessParametersCsv,
  buildSourcesCsv,
} from '../src/services/exports';
import { toCsv } from '../src/utils/csv';

const data = loadResearchData();
const sources = data.sources.sources;
const stats = computeSourceStats(sources, data.sources.gaps);
const index = buildSourceIndex(data);
const searchIndex = buildSearchIndex(data);

describe('数据层完整性', () => {
  it('读取 10 个 JSON 并通过运行时校验（无错误）', () => {
    const issues = validateResearchData(data);
    expect(issues.filter((issue) => issue.level === 'error')).toEqual([]);
    expect(data.manifest.source_count).toBe(sources.length);
  });

  it('来源台账统计真实反映数据（不写死）', () => {
    expect(stats.total).toBe(78);
    expect(stats.byType).toEqual({ A: 21, B: 18, C: 6, D: 1, E: 23, F: 1, G: 8 });
    expect(stats.deskChecked).toBe(67);
    expect(stats.deskUnchecked).toBe(11);
    expect(stats.humanChecked).toBe(78);
    expect(stats.fieldChecked).toBe(0);
    expect(stats.gapCount).toBe(8);
    expect(stats.publisherCount).toBeGreaterThan(40);
  });

  it('A—G 等级标签来自 project.json.data_policy', () => {
    const meta = parseGradeMeta(data.project.data_policy);
    expect(meta.map((item) => item.grade)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(meta[0].label).toBe('企业官方公开数据');
    expect(meta[3].label).toContain('实地走访数据');
  });

  it('生成的 public/data 副本与 data/ 原件一致', () => {
    for (const filename of [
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
    ]) {
      const original = fs.readFileSync(path.join(PROJECT_ROOT, 'data', filename));
      const copy = fs.readFileSync(path.join(PLATFORM_ROOT, 'public', 'data', filename));
      expect(copy.equals(original)).toBe(true);
      expect(data.manifest.files[filename].same_as_source).toBe(true);
    }
  });

  it('构建清单中的本地证据均实际存在（公开仓库不随附第三方证据）', () => {
    for (const [id, entry] of Object.entries(data.manifest.evidence)) {
      expect(entry.exists).toBe(true);
      expect(id.length).toBeGreaterThan(0);
      expect(fs.existsSync(path.join(PLATFORM_ROOT, 'public', 'evidence', entry.local_file))).toBe(true);
    }
  });
});

describe('来源关联与反向追溯', () => {
  it('全部 78 条来源均被引用，且无悬空引用', () => {
    expect(index.citedSourceIds.size).toBe(78);
    expect(index.totalCitations).toBeGreaterThan(500);
    for (const source of sources) {
      expect(citationsForSource(index, source.id).length).toBeGreaterThan(0);
    }
    expect(index.byModule.get('sources')).toBe(78);
  });

  it('各模块引用来源数量来自真实扫描', () => {
    expect(index.byModule.get('process')).toBeGreaterThanOrEqual(34);
    expect(index.byModule.get('equipment')).toBeGreaterThanOrEqual(32);
    expect(index.byModule.get('quality')).toBeGreaterThanOrEqual(37);
    expect(index.byModule.get('overview')).toBeGreaterThanOrEqual(52);
  });

  it('来源可反向定位到具体记录与 JSON 路径', () => {
    const citations = citationsForSource(index, 'A-09');
    const processCitation = citations.find(
      (citation) => citation.moduleId === 'process' && citation.fieldPath.includes('process.nodes'),
    );
    expect(processCitation).toBeDefined();
    expect(processCitation?.fieldPath).toContain('process.');
    expect(processCitation?.recordLabel).toBeTruthy();
    expect(citationPath(processCitation!)).toMatch(/^\/process\?node=/);
    const groups = groupCitations(citations);
    expect(groups.some((group) => group.moduleId === 'equipment')).toBe(true);
    expect(groups.some((group) => group.moduleId === 'process')).toBe(true);
  });

  it('来源详情可按 source_id 查找且覆盖企业模块', () => {
    const citations = citationsForSource(index, 'A-01');
    expect(citations.length).toBeGreaterThan(10);
    expect(citations.some((citation) => citation.moduleId === 'overview')).toBe(true);
    expect(citations.some((citation) => citation.moduleId === 'product')).toBe(true);
  });
});

describe('筛选与搜索', () => {
  it('证据等级筛选：G 类 8 条', () => {
    const filtered = filterSourceList(sources, { ...EMPTY_SOURCE_FILTERS, grades: ['G'] }, index);
    expect(filtered).toHaveLength(8);
    expect(filtered.every((source) => source.type === 'G')).toBe(true);
  });

  it('核实状态筛选：未做页面级核对 11 条、现场已核实 0 条', () => {
    const unchecked = filterSourceList(sources, { ...EMPTY_SOURCE_FILTERS, verification: ['desk-unchecked'] }, index);
    const field = filterSourceList(sources, { ...EMPTY_SOURCE_FILTERS, verification: ['field-checked'] }, index);
    expect(unchecked).toHaveLength(11);
    expect(field).toHaveLength(0);
  });

  it('模块筛选与全局筛选口径区分（全局来源标识不按模块隐藏）', () => {
    const processSources = filterSourceList(sources, { ...EMPTY_SOURCE_FILTERS, moduleId: 'process' }, index);
    expect(processSources.length).toBe(index.byModule.get('process'));
    const chipFilters = normalizeFilters({ ...EMPTY_SOURCE_FILTERS, moduleId: 'process', grades: ['G'] });
    expect(matchesSourceForChip(sources.find((source) => source.type === 'G')!, chipFilters)).toBe(true);
    expect(matchesSourceForChip(sources.find((source) => source.type === 'A')!, chipFilters)).toBe(false);
  });

  it('年份与发布机构筛选', () => {
    const years = collectYears(sources);
    expect(years).toContain('2026');
    const firstPublisher = sources[0].publisher;
    const filtered = filterSourceList(
      sources,
      { ...EMPTY_SOURCE_FILTERS, publishers: [firstPublisher] },
      index,
    );
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((source) => source.publisher === firstPublisher)).toBe(true);
  });

  it('搜索：来源 ID 精确命中排第一', () => {
    const hits = searchItems(searchIndex, 'A-01');
    expect(hits[0].item.sourceId).toBe('A-01');
    expect(hits[0].item.module).toBe('sources');
  });

  it('搜索：工艺工序、工艺参数、设备、质量要素与优势', () => {
    expect(searchItems(searchIndex, '压片').some((hit) => hit.item.id === 'process-tableting')).toBe(true);
    expect(searchItems(searchIndex, '压片压力').some((hit) => hit.item.type === '工艺参数')).toBe(true);
    expect(searchItems(searchIndex, '菲特P3200').some((hit) => hit.item.id === 'equipment-fette-p3200')).toBe(true);
    expect(searchItems(searchIndex, '偏差管理').some((hit) => hit.item.id === 'quality-element-偏差管理')).toBe(true);
    expect(searchItems(searchIndex, '品牌与品类心智').some((hit) => hit.item.id === 'advantage-brand')).toBe(true);
  });
});

describe('工艺参数与设备关联', () => {
  it('13 道工序、3 个阶段、36 项参数、14 项待核实', () => {
    const summary = summarizeProcess(data.process);
    expect(summary.nodes).toBe(13);
    expect(summary.groups).toBe(3);
    expect(summary.parameters).toBe(36);
    expect(summary.gapParameters).toBe(14);
  });

  it('参数数据性质：法定依据 / 专利文献 / 未公开待核实', () => {
    const extraction = data.process.nodes.find((node) => node.id === 'extraction')!;
    const times = extraction.parameters.find((parameter) => parameter.label === '提取次数')!;
    expect(analyzeParameter(times).nature).toBe('public');

    const granulation = data.process.nodes.find((node) => node.id === 'granulation')!;
    const patent = granulation.parameters.find((parameter) => parameter.label === '专利实施例参考')!;
    expect(analyzeParameter(patent).nature).toBe('patent');

    const tableting = data.process.nodes.find((node) => node.id === 'tableting')!;
    const pressure = tableting.parameters.find((parameter) => parameter.label.includes('压片压力'))!;
    expect(analyzeParameter(pressure).nature).toBe('gap');
    expect(analyzeParameter(pressure).isGap).toBe(true);
  });

  it('企业设备—工序关联严格按数据文本匹配', () => {
    const links = buildEquipmentLinks(data.equipment, data.process);
    const byId = new Map(links.map((link) => [link.equipmentId, link]));

    expect(byId.get('fette-p3200')?.processNodeIds).toEqual(['tableting']);
    expect(byId.get('fette-multi')?.processNodeIds).toEqual(['tableting']);
    expect(byId.get('ima-granulator')?.processNodeIds).toEqual(['granulation']);
    expect(byId.get('coaters-abc')?.processNodeIds).toEqual(['coating']);
    expect(byId.get('uhlmann-blister')?.processNodeIds).toEqual(['packaging']);
    expect(byId.get('extraction')?.processNodeIds).toEqual(['extraction']);
    expect(byId.get('mes')?.processNodeIds).toEqual([]);
    expect(byId.get('mes')?.crossCutting).toContain('MES');
    expect(byId.get('agv-robots')?.processNodeIds).toEqual([]);
    expect(byId.get('agv-robots')?.nature).toBe('enterprise');

    // Industry reference equipment is flagged separately.
    expect(byId.get('canaan-bgx250')?.nature).toBe('reference');
    expect(byId.get('canaan-bgx250')?.processNodeIds).toEqual(['coating']);
    expect(byId.get('fette-3200i')?.nature).toBe('reference');
  });

  it('压片工序设备文本可反查企业设备', () => {
    const tableting = data.process.nodes.find((node) => node.id === 'tableting')!;
    const matched = tableting.equipment.flatMap((text) =>
      confirmedEquipmentForNodeText(text, data.equipment.confirmed_equipment).map((item) => item.id),
    );
    expect(matched).toContain('fette-p3200');
    expect(matched).toContain('fette-multi');
    expect(matched).not.toContain('fette-3200i');
  });

  it('每个工序均有可统计的参数摘要', () => {
    for (const node of data.process.nodes) {
      const statsForNode = summarizeNodeParameters(node);
      expect(statsForNode.total).toBe(node.parameters.length);
      expect(statsForNode.publicCount + statsForNode.patentCount + statsForNode.gapCount + statsForNode.unknownCount).toBe(
        statsForNode.total,
      );
    }
  });
});

describe('来源字段辅助函数', () => {
  it('可信度归一化保留原文可展示的层级', () => {
    expect(credibilityTier('高（上市公司公告）')).toBe('高');
    expect(credibilityTier('中高（企业官网自述）')).toBe('中高');
    expect(credibilityTier('中低（二次转引，缺少原始研究报告与统计口径）')).toBe('中低');
    expect(credibilityTier('低至中（第三方镜像；未直接取得NMPA结果数）')).toBe('中低');
    expect(credibilityTier('不适用（尚无实地数据）')).toBe('不适用');
    expect(credibilityTier('')).toBe('未注明');
  });

  it('发布年份从自由文本中提取', () => {
    expect(publishedYear('2026-03-20')).toBe('2026');
    expect(publishedYear('2025年')).toBe('2025');
    expect(publishedYear('未注明')).toBeNull();
    expect(publishedYear('说明书修')).toBeNull();
  });
});

describe('CSV 导出', () => {
  it('CSV 转义逗号、引号、换行与布尔值', () => {
    const csv = toCsv(['名称', '备注', '已核对'], [['A, B', '引号"测试"\n换行', true]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"A, B"');
    expect(csv).toContain('"引号""测试""\n换行"');
    expect(csv).toContain('是');
  });

  it('来源台账导出保留 source_id、证据等级与核实状态', () => {
    const file = buildSourcesCsv(sources, index);
    expect(file.rowCount).toBe(78);
    expect(file.content).toContain('source_id');
    expect(file.content).toContain('证据等级');
    expect(file.content).toContain('文件/页面级核对');
    expect(file.content).toContain('A-01');
    expect(file.content).toContain('人工复核');
    const filtered = filterSourceList(sources, { ...EMPTY_SOURCE_FILTERS, grades: ['G'] }, index);
    expect(buildSourcesCsv(filtered, index).rowCount).toBe(8);
  });

  it('设备导出区分企业公开设备与行业参考设备', () => {
    const file = buildEquipmentCsv(data.equipment, data.process);
    expect(file.rowCount).toBe(14);
    expect(file.content).toContain('equipment_id');
    expect(file.content).toContain('fette-p3200');
    expect(file.content).toContain('行业参考设备（非企业实际配置）');
    expect(file.content).toContain('关联工序');
    expect(file.content).toContain('压片');
    expect(file.content).toContain('source_ids');
  });

  it('工艺参数导出保留 36 行参数、source_id 与数据性质', () => {
    const file = buildProcessParametersCsv(data.process);
    expect(file.rowCount).toBe(36);
    expect(file.content).toContain('process_id');
    expect(file.content).toContain('tableting');
    expect(file.content).toContain('数据性质');
    expect(file.content).toContain('未公开/待核实');
    expect(file.content).toContain('专利/文献参考');
    expect(file.content).toContain('参数source_ids');
  });
});
