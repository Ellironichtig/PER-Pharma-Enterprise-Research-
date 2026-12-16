import type { EvidenceGrade, JsonObject, ResearchData } from '../types/data';

export type SearchModuleId =
  | 'overview'
  | 'company'
  | 'product'
  | 'process'
  | 'equipment'
  | 'quality'
  | 'data'
  | 'advantages'
  | 'sources';

export interface SearchItem {
  id: string;
  module: SearchModuleId;
  moduleLabel: string;
  type: string;
  title: string;
  subtitle: string;
  keywords: string;
  path: string;
  grade?: EvidenceGrade;
  sourceId?: string;
  badge?: string;
}

function clip(text: string, max = 90): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

/** Flatten strings/numbers from a small data fragment for keyword search. */
function collect(value: unknown, depth = 3): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (depth <= 0) return '';
  if (Array.isArray(value)) {
    return value
      .map((item) => collect(item, depth - 1))
      .filter(Boolean)
      .join(' ');
  }
  if (typeof value === 'object') {
    return Object.values(value as JsonObject)
      .map((item) => collect(item, depth - 1))
      .filter(Boolean)
      .join(' ');
  }
  return '';
}

function sourceIdList(ids: unknown): string {
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string').join(' ') : '';
}

export function buildSearchIndex(data: ResearchData): SearchItem[] {
  const items: SearchItem[] = [];
  const push = (item: SearchItem) => items.push(item);

  // ---------- 项目总览 ----------
  push({
    id: 'project-overview',
    module: 'overview',
    moduleLabel: '项目总览',
    type: '项目',
    title: data.project.title,
    subtitle: data.project.subtitle,
    keywords: collect([data.project.kicker, data.project.status, data.project.phase_gate, data.project.research_question]),
    path: '/',
  });

  // ---------- 企业概况 ----------
  const company = data.company;
  const identity = company.identity;
  push({
    id: 'company-identity',
    module: 'company',
    moduleLabel: '企业概况',
    type: '企业',
    title: String(identity.name ?? '企业基本信息'),
    subtitle: `${identity.ownership ?? ''} · ${identity.industry ?? ''}`.trim(),
    keywords: collect([identity, company.latest_reported_data]),
    path: '/company?focus=company-identity',
    badge: 'A—G · 共' + company.source_ids.length + '条来源',
  });
  push({
    id: 'company-financials',
    module: 'company',
    moduleLabel: '企业概况',
    type: '财务',
    title: '财务与经营快照',
    subtitle: `2025年营业收入 ${company.snapshot_2025.revenue_yi} 亿元 · 归母净利润 ${company.snapshot_2025.net_profit_yi} 亿元`,
    keywords: collect([company.snapshot_2025, company.segments_2025, company.snapshot_2026_h1, company.segments_2026_h1]),
    path: '/company?focus=company-financials',
  });
  push({
    id: 'company-manufacturing',
    module: 'company',
    moduleLabel: '企业概况',
    type: '生产制造',
    title: '生产基地与制造能力',
    subtitle: `${company.manufacturing.main_base ?? ''} · ${company.manufacturing.main_base_area ?? ''}`,
    keywords: collect([company.manufacturing, company.bases, company.quality_public_highlights]),
    path: '/company?focus=company-manufacturing',
  });
  for (const base of company.bases) {
    push({
      id: `company-base-${base.name}`,
      module: 'company',
      moduleLabel: '企业概况',
      type: '生产基地',
      title: String(base.name),
      subtitle: `${base.location ?? ''} · ${base.role ?? ''}`.trim(),
      keywords: collect(base),
      path: '/company?focus=company-manufacturing',
    });
  }
  for (const event of company.timeline) {
    push({
      id: `company-timeline-${event.year}`,
      module: 'company',
      moduleLabel: '企业概况',
      type: '发展沿革',
      title: `${event.year} 年`,
      subtitle: clip(String(event.event ?? ''), 80),
      keywords: collect(event),
      path: '/company?focus=company-timeline',
    });
  }
  for (const license of company.licenses) {
    push({
      id: `company-license-${license.label}`,
      module: 'company',
      moduleLabel: '企业概况',
      type: '生产资质',
      title: `${license.label ?? '许可证'} ${license.number ?? ''}`.trim(),
      subtitle: clip(String(license.scope ?? ''), 80),
      keywords: collect(license),
      path: '/company?focus=company-licenses',
    });
  }
  push({
    id: 'company-rd',
    module: 'company',
    moduleLabel: '企业概况',
    type: '研发',
    title: '研发投入与平台',
    subtitle: `研发投入 ${company.rd.investment_yi} 亿元 · 研发人员 ${company.rd.personnel} 人`,
    keywords: collect([company.rd, company.employees]),
    path: '/company?focus=company-rd',
  });

  // ---------- 药品信息 ----------
  const product = data.product;
  const pIdentity = product.identity;
  push({
    id: 'product-identity',
    module: 'product',
    moduleLabel: '药品信息',
    type: '药品',
    title: String(pIdentity.generic_name ?? '健胃消食片'),
    subtitle: `${pIdentity.spec ?? ''} · ${pIdentity.approval_number ?? ''}`.trim(),
    keywords: collect([pIdentity, product.target]),
    path: '/product?focus=product-identity',
  });
  push({
    id: 'product-formula',
    module: 'product',
    moduleLabel: '药品信息',
    type: '处方',
    title: '药材处方与辅料',
    subtitle: `${product.formula.herbs.length} 味药材 · 药典投料基准 ${product.formula.herb_total_g_per_batch} g/批`,
    keywords: collect([product.formula]),
    path: '/product?focus=product-formula',
  });
  for (const herb of product.formula.herbs) {
    push({
      id: `product-herb-${herb.name}`,
      module: 'product',
      moduleLabel: '药品信息',
      type: '药材',
      title: `${herb.name} ${herb.latin}`,
      subtitle: clip(herb.traditional_role, 80),
      keywords: collect(herb),
      path: '/product?focus=product-formula',
    });
  }
  push({
    id: 'product-quality',
    module: 'product',
    moduleLabel: '药品信息',
    type: '质量控制',
    title: '药品质量标准与质量控制',
    subtitle: `含量测定指标：${product.quality.marker ?? ''} · 0.8g规格 ${product.quality.marker_limit?.['0.8g'] ?? ''}`,
    keywords: collect([product.quality]),
    path: '/product?focus=product-quality',
  });
  push({
    id: 'product-stability',
    module: 'product',
    moduleLabel: '药品信息',
    type: '稳定性',
    title: '稳定性与生物药剂学',
    subtitle: clip(String(product.stability.evidence_status ?? ''), 80),
    keywords: collect([product.stability, product.biopharmaceutics, product.pharmacology]),
    path: '/product?focus=product-stability',
  });
  push({
    id: 'product-market',
    module: 'product',
    moduleLabel: '药品信息',
    type: '产品市场',
    title: '产品产销量与市场',
    subtitle: `${product.market.production_2025_wan_boxes} 万盒（生产） · ${product.market.sales_2025_wan_boxes} 万盒（销售）`,
    keywords: collect([product.market, product.competitor_reference, product.literature_and_patents]),
    path: '/product?focus=product-market',
  });

  // ---------- 生产工艺 ----------
  for (const node of data.process.nodes) {
    push({
      id: `process-${node.id}`,
      module: 'process',
      moduleLabel: '生产工艺',
      type: '工序',
      title: `${String(node.order).padStart(2, '0')} ${node.name}`,
      subtitle: clip(node.purpose, 80),
      keywords: collect([node.purpose, node.equipment, node.cpp, node.cqa, node.qc, node.analysis, node.verification, node.gap]) + ' ' + sourceIdList(node.source_ids),
      path: `/process?node=${encodeURIComponent(node.id)}`,
      badge: '工序',
    });
    for (const parameter of node.parameters) {
      push({
        id: `process-${node.id}-param-${parameter.label}`,
        module: 'process',
        moduleLabel: '生产工艺',
        type: '工艺参数',
        title: `${node.name} · ${parameter.label}`,
        subtitle: clip(parameter.value, 90),
        keywords: collect([parameter, node.name, node.cpp, node.cqa]) + ' ' + sourceIdList(node.source_ids),
        path: `/process?node=${encodeURIComponent(node.id)}`,
        badge: '工艺参数',
      });
    }
  }
  for (const cross of data.process.cross_cutting) {
    push({
      id: `process-cross-${cross.name}`,
      module: 'process',
      moduleLabel: '生产工艺',
      type: '跨工序系统',
      title: cross.name,
      subtitle: clip(cross.scope, 90),
      keywords: collect(cross),
      path: '/process?focus=process-cross-cutting',
    });
  }

  // ---------- 生产设备 ----------
  for (const equipment of data.equipment.confirmed_equipment) {
    push({
      id: `equipment-${equipment.id}`,
      module: 'equipment',
      moduleLabel: '生产设备',
      type: '企业公开设备',
      title: equipment.name,
      subtitle: `${equipment.brand ?? ''} ${equipment.model ?? ''} · ${equipment.location ?? ''}`.trim(),
      keywords: collect(equipment),
      path: `/equipment?focus=${encodeURIComponent(equipment.id)}`,
      badge: '企业公开设备',
    });
  }
  for (const equipment of data.equipment.reference_equipment) {
    push({
      id: `equipment-ref-${equipment.id}`,
      module: 'equipment',
      moduleLabel: '生产设备',
      type: '行业参考设备',
      title: equipment.name,
      subtitle: clip(`${equipment.brand} ${equipment.model} · ${equipment.spec}`, 90),
      keywords: collect(equipment),
      path: `/equipment?focus=${encodeURIComponent(equipment.id)}`,
      badge: '行业参考（非企业实际）',
    });
  }
  push({
    id: 'equipment-facility',
    module: 'equipment',
    moduleLabel: '生产设备',
    type: '厂房设施',
    title: '厂房设施与数字化平台',
    subtitle: `${data.equipment.facility.main_base ?? ''} · ${data.equipment.facility.licensed_scope ?? ''}`.trim(),
    keywords: collect([data.equipment.facility, data.equipment.digital, data.equipment.capacity_2019, data.equipment.capacity_2026_eia, data.equipment.line_mapping_2026]),
    path: '/equipment?focus=equipment-facility',
  });

  // ---------- GMP 质量 ----------
  push({
    id: 'quality-system',
    module: 'quality',
    moduleLabel: 'GMP质量',
    type: '质量体系',
    title: '企业质量体系公开线索',
    subtitle: clip(String(data.quality.company_quality_system.strategy ?? ''), 90),
    keywords: collect([data.quality.company_quality_system, data.quality.current_license, data.quality.inspection_history]),
    path: '/quality?focus=quality-system',
  });
  for (const element of data.quality.element_matrix) {
    push({
      id: `quality-element-${element.element}`,
      module: 'quality',
      moduleLabel: 'GMP质量',
      type: '质量要素',
      title: element.element,
      subtitle: clip(element.status, 90),
      keywords: collect(element) + ' ' + sourceIdList(element.source_ids),
      path: `/quality?element=${encodeURIComponent(element.element)}`,
      badge: 'GMP要素',
    });
  }
  for (const chain of data.quality.risk_chain) {
    push({
      id: `quality-risk-${chain.process}`,
      module: 'quality',
      moduleLabel: 'GMP质量',
      type: '质量风险链',
      title: `质量风险链 · ${chain.process}`,
      subtitle: clip(chain.risk, 90),
      keywords: collect(chain),
      path: `/quality?focus=quality-risk-chain`,
    });
  }
  for (const inspection of data.quality.inspection_history) {
    push({
      id: `quality-inspection-${inspection.date}`,
      module: 'quality',
      moduleLabel: 'GMP质量',
      type: 'GMP检查',
      title: `GMP检查 · ${inspection.date}`,
      subtitle: clip(`${inspection.type} · ${inspection.result}`, 90),
      keywords: collect(inspection),
      path: '/quality?focus=quality-inspections',
    });
  }

  // ---------- 生产数据 ----------
  push({
    id: 'data-financial',
    module: 'data',
    moduleLabel: '生产数据',
    type: '财务',
    title: '2023—2025 年营收与净利润',
    subtitle: '单位：亿元 · 上市公司定期报告',
    keywords: collect([data.market.financial_trend, data.market.financial_trend_h1_2026, data.market.segment_2025, data.market.segment_2026_h1]),
    path: '/data?focus=data-financial',
  });
  for (const row of data.market.products_2025) {
    push({
      id: `data-product-${row.name}`,
      module: 'data',
      moduleLabel: '生产数据',
      type: '产销量',
      title: `${row.name}（${row.unit}）`,
      subtitle: `生产 ${row.production} · 销售 ${row.sales} · 库存 ${row.inventory}`,
      keywords: collect(row),
      path: '/data?focus=data-production',
    });
  }
  push({
    id: 'data-industry',
    module: 'data',
    moduleLabel: '生产数据',
    type: '行业参考',
    title: '行业与市场口径',
    subtitle: '行业规模、OTC 市场、集采与市场份额',
    keywords: collect([data.market.industry_context, data.market.market_position, data.market.peer_comparison, data.market.procurement_2026, data.market.competitive_analysis]),
    path: '/data?focus=data-industry',
  });
  push({
    id: 'data-capacity',
    module: 'data',
    moduleLabel: '生产数据',
    type: '产能口径',
    title: '产能与设计规模',
    subtitle: '2019 年设计产能与 2026 年环评规模，不等同于实际产量',
    keywords: collect([data.equipment.capacity_2019, data.equipment.capacity_2026_eia, data.equipment.line_mapping_2026, data.market.capacity_2026_eia]),
    path: '/data?focus=data-capacity',
  });
  push({
    id: 'data-rd',
    module: 'data',
    moduleLabel: '生产数据',
    type: '研发',
    title: '研发投入与人员',
    subtitle: '2024—2025 年研发投入、专利与研发人员',
    keywords: collect([data.market.rd, data.company.rd]),
    path: '/data?focus=data-rd',
  });

  // ---------- 竞争优势 ----------
  for (const advantage of data.advantages.items) {
    push({
      id: `advantage-${advantage.id}`,
      module: 'advantages',
      moduleLabel: '竞争优势',
      type: '优势',
      title: advantage.name,
      subtitle: clip(advantage.judgment, 90),
      keywords: collect([advantage.chain, advantage.caveat, advantage.score_basis, advantage.judgment]) + ' ' + sourceIdList(advantage.source_ids),
      path: `/advantages?focus=${encodeURIComponent(advantage.id)}`,
      badge: `${advantage.score} 分 · ${advantage.strength}`,
    });
  }
  push({
    id: 'advantages-scoring',
    module: 'advantages',
    moduleLabel: '竞争优势',
    type: '评分方法',
    title: '优势评分与置信度',
    subtitle: `${data.advantages.scoring.overall_score} / 5 · ${data.advantages.scoring.overall_confidence}`,
    keywords: collect([data.advantages.scoring, data.advantages.method, data.advantages.overall, data.advantages.stage6_waiver, data.advantages.risks]),
    path: '/advantages?focus=advantages-scoring',
  });

  // ---------- 来源与可信度 ----------
  for (const source of data.sources.sources) {
    push({
      id: `source-${source.id}`,
      module: 'sources',
      moduleLabel: '来源与可信度',
      type: '来源',
      title: `${source.id} · ${source.title}`,
      subtitle: `${source.publisher ?? ''} · ${source.published || '未注明日期'}`,
      keywords: `${source.id} ${source.type} ${source.type_label} ${source.publisher} ${source.key_statement} ${source.credibility} ${source.verification_note} ${source.period} ${source.published}`,
      path: `/sources?id=${encodeURIComponent(source.id)}`,
      grade: source.type,
      sourceId: source.id,
      badge: '来源',
    });
  }

  return items;
}

function normalize(text: string): string {
  return text.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
}

export interface SearchHit {
  item: SearchItem;
  score: number;
}

export function searchItems(index: SearchItem[], query: string, limit = 30): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(' ').filter(Boolean);
  const upper = q.toUpperCase();
  const hits: SearchHit[] = [];
  for (const item of index) {
    const title = normalize(item.title);
    const keywords = normalize(item.keywords);
    const subtitle = normalize(item.subtitle);
    const haystack = `${item.id} ${title} ${subtitle} ${keywords} ${normalize(item.moduleLabel)} ${normalize(item.badge ?? '')}`;
    if (!tokens.every((token) => haystack.includes(token))) continue;
    let score = 0;
    if (item.id.toUpperCase() === upper) score += 1200;
    if (item.sourceId && item.sourceId.toUpperCase() === upper) score += 1200;
    if (title === q) score += 500;
    if (title.startsWith(q)) score += 300;
    if (title.includes(q)) score += 180;
    if (keywords.includes(q)) score += 90;
    if (subtitle.includes(q)) score += 70;
    if (item.module === 'sources') score += 4;
    score += Math.max(0, 20 - item.title.length / 10);
    hits.push({ item, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'zh-Hans-CN')).slice(0, limit);
}
