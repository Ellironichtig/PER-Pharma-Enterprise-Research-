import { useMemo } from 'react';
import { Table, Tabs, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EChart } from '../components/EChart';
import { FieldItem } from '../components/FieldItem';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { BulletList } from '../components/BulletList';
import { DataNatureBadge } from '../components/DataNatureBadge';
import { useResearch } from '../services/dataContext';
import { useFocusParam } from '../hooks/useFocusParam';
import { sourceIdsFromText } from '../services/analysis';
import { herbBarOption } from '../charts/options';
import type { JsonObject, QualityAttribute } from '../types/data';

const VERSION_KEYS = [
  { key: '0_8g_film_coated', label: '0.8g 含糖型（本研究目标）', target: true },
  { key: '0_8g_sugar_free_film_coated', label: '0.8g 无糖型', target: false },
  { key: '0_5g_film_coated', label: '0.5g 含糖型', target: false },
];

export default function ProductPage() {
  useFocusParam('focus');
  const { data } = useResearch();
  const { product } = data;
  const identity = product.identity;
  const formula = product.formula;
  const quality = product.quality;
  const family = product.product_family;
  const versions = family.versions as JsonObject[];
  const qualityAttributes = quality.quality_attributes;
  const standards = quality.standards as Record<string, Record<string, unknown>>;
  const competitor = product.competitor_reference as JsonObject;
  const literature = product.literature_and_patents as JsonObject;
  const stage3 = product.stage3;

  const herbOption = useMemo(() => herbBarOption(formula.herbs), [formula.herbs]);
  const labelEvidence = data.manifest.evidence?.['A-20'];
  const base = import.meta.env.BASE_URL || './';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  const labelImage = labelEvidence?.exists ? `${prefix}${labelEvidence.url}` : null;

  const versionColumns: ColumnsType<JsonObject> = [
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 170 },
    { title: '批准文号', dataIndex: 'approval_number', key: 'approval_number', width: 140 },
    { title: '含糖类型', dataIndex: 'sugar', key: 'sugar', width: 80 },
    { title: '执行标准', dataIndex: 'standard', key: 'standard' },
    { title: '包装规格', dataIndex: 'packaging', key: 'packaging' },
    { title: '说明书有效期', dataIndex: 'shelf_life_2025_label', key: 'shelf_life_2025_label', width: 110 },
    {
      title: '来源',
      key: 'source',
      width: 120,
      render: (_: unknown, record) => <SourceChips ids={(record.source as string[]) ?? []} max={4} />,
    },
  ];

  const qaColumns: ColumnsType<QualityAttribute> = [
    { title: '质量属性', dataIndex: 'attribute', key: 'attribute', width: 150 },
    { title: '类型', dataIndex: 'type', key: 'type', width: 150 },
    { title: '控制方式', dataIndex: 'control', key: 'control' },
    { title: '关联工序', dataIndex: 'process_link', key: 'process_link', width: 160 },
  ];

  const competitorColumns: ColumnsType<JsonObject> = [
    { title: '企业 / 对象', dataIndex: 'company', key: 'company' },
    { title: '批准文号', dataIndex: 'approval_number', key: 'approval_number' },
    { title: '规格', dataIndex: 'spec', key: 'spec' },
    {
      title: '核对状态',
      dataIndex: 'verification',
      key: 'verification',
      render: (value: unknown) => <span className="text-xs text-muted">{String(value ?? '')}</span>,
    },
    {
      title: '来源',
      key: 'source',
      render: (_: unknown, record) => <SourceChips ids={record.source ? [String(record.source)] : []} max={3} />,
    },
  ];

  const literatureColumns: ColumnsType<JsonObject> = [
    {
      title: '编号',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} />,
    },
    { title: '类型', dataIndex: 'type', key: 'type', width: 80 },
    { title: '标题', dataIndex: 'title', key: 'title' },
    { title: '用途与限制', dataIndex: 'use', key: 'use', width: 260 },
    { title: '核对程度', dataIndex: 'evidence', key: 'evidence', width: 180 },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 B · 药品信息"
        title="健胃消食片：代表性药品专业研究"
        description={String(identity.indication ?? '')}
        actions={<SourceChips ids={product.source_ids} max={6} label="本模块来源" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="通用名称" value={String(identity.generic_name ?? '')} hint={String(identity.pinyin ?? '')} tone="accent" />
        <KpiCard label="批准文号" value={String(identity.approval_number ?? '')} hint={String(identity.otc_class ?? '')} />
        <KpiCard label="剂型" value={String(identity.dosage_form ?? '')} hint={String(identity.spec ?? '')} />
        <KpiCard label="给药途径" value={String(identity.route ?? '')} hint={`说明书修订日期 ${String(identity.instruction_revision_date ?? '')}`} />
      </div>

      <SectionCard
        id="product-identity"
        title="药品基本信息"
        subtitle="目标规格：0.8g 含糖型薄膜衣片（Z20013220）。0.8g 含糖/无糖与 0.5g 规格、批准文号、辅料和执行标准不同，不能混写。"
        extra={<SourceChips ids={[(identity.source_ids as string[] | undefined) ?? [], (identity.historical_source_ids as string[] | undefined) ?? []].flat()} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_300px]">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <FieldItem label="通用名称 / 拼音" value={`${String(identity.generic_name ?? '')} · ${String(identity.pinyin ?? '')}`} />
            <FieldItem label="品牌" value={String(identity.brand ?? '')} note={String(identity.market_name_note ?? '')} />
            <FieldItem label="批准文号" value={String(identity.approval_number ?? '')} note={String(identity.approval_number_note ?? '')} />
            <FieldItem label="OTC（非处方药）分类 / 类别" value={`${String(identity.otc_class ?? '')} · ${String(identity.category ?? '')}`} />
            <FieldItem label="剂型" value={String(identity.dosage_form ?? '')} note={String(identity.dosage_form_note ?? '')} />
            <FieldItem label="规格" value={String(identity.spec ?? '')} />
            <FieldItem label="用法用量" value={String(identity.dosage ?? '')} />
            <FieldItem label="功能主治" value={String(identity.indication ?? '')} />
            <FieldItem label="性状" value={String(identity.appearance ?? '')} />
            <FieldItem label="不良反应 / 禁忌" value={`${String(identity.adverse_reactions ?? '')} / ${String(identity.contraindications ?? '')}`} />
            <FieldItem label="贮藏" value={String(identity.storage ?? '')} />
            <FieldItem label="有效期" value={String(identity.shelf_life ?? '')} note={String(identity.shelf_life_note ?? '')} />
            <FieldItem label="包装" value={String(identity.packaging ?? '')} note={String(identity.packaging_note ?? '')} />
            <FieldItem label="执行标准" value={String(identity.standard ?? '')} note={String(identity.standard_note ?? '')} />
            <FieldItem label="上市许可持有人 / 生产企业" value={String(identity.manufacturer ?? '')} note={String(identity.production_address ?? '')} />
            <FieldItem label="说明书版本" value={String(identity.instruction_revision_date ?? '')} note={String(identity.instruction_version_note ?? '')} />
          </div>
          <div>
            {labelImage ? (
              <a href={labelImage} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-line">
                <img src={labelImage} alt="A-20 2025-09-30 修订版健胃消食片说明书（0.8g 含糖型）" className="w-full object-contain" />
              </a>
            ) : null}
            <div className="mt-2 text-[11px] leading-relaxed text-muted">
              本地证据 A-20：2025-09-30 修订版 0.8g 含糖型说明书图片（点击查看原图）。2026-04-28/30 备案后的说明书与标签尚未取得。
            </div>
            <Note className="mt-3" tone="warn">{String(identity.production_site_note ?? '')}</Note>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">产品家族：三个规格版本</div>
          <div className="overflow-x-auto">
            <Table<JsonObject>
              rowKey={(record) => String(record.approval_number) + String(record.spec) + String(record.sugar)}
              columns={versionColumns}
              dataSource={versions}
              pagination={false}
              size="small"
              scroll={{ x: 900 }}
            />
          </div>
          <Note className="mt-2" tone="muted">{String(family.note ?? '')}</Note>
        </div>
      </SectionCard>

      <SectionCard
        id="product-formula"
        title="处方、药材与辅料"
        subtitle="药典法定处方基准与说明书辅料种类；商业批处方、辅料用量、包衣材料与增重未公开，禁止推测。"
        extra={<SourceChips ids={(formula.source_ids as string[] | undefined) ?? []} max={8} />}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="药典投料总量" value={`${formula.herb_total_g_per_batch} g`} hint="每1000片（0.8g/片）" />
          <KpiCard label="药材折合片重" value={`${formula.herb_mass_per_tablet_0_8g_mg} mg/片`} hint="1000片基准折算" />
          <KpiCard
            label="药材占片重比例"
            value={`${formula.herb_mass_fraction_pct}%`}
            hint="根据公开数据计算（F-01）"
            tone="accent"
          />
          <KpiCard label="药材味数" value={`${formula.herbs.length} 味`} hint="太子参、陈皮、山药、炒麦芽、山楂" />
        </div>
        <Note className="mt-3" tone="info">{String(formula.batch_basis_note ?? '')}</Note>
        <div className="mt-4 grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">药材投料量（每 1000 片）</div>
            <EChart option={herbOption} height={250} />
            <div className="chart-caption">来源：B-08 药典制法、F-01 计算；深色柱为陈皮（法定含量测定指标橙皮苷的来源药材）。</div>
          </div>
          <div className="space-y-2">
            {formula.herbs.map((herb) => (
              <div key={herb.name} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-ink">
                    {herb.name}
                    <span className="ml-1.5 text-[11px] font-normal italic text-muted">{herb.latin}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-accent-dark">{herb.amount_g_per_batch} g/批</span>
                    <SourceChips ids={herb.evidence} max={4} />
                  </div>
                </div>
                <div className="mt-1 text-xs leading-relaxed text-ink/85">{herb.traditional_role}</div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{herb.composition_note}</div>
              </div>
            ))}
          </div>
        </div>
        <Note className="mt-3" tone="muted">{String(formula.herb_mass_fraction_note ?? '')}</Note>
        <div className="mt-4 rounded-lg border border-line bg-surfaceAlt/40 p-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-ink">药典法定制法框架</div>
            <SourceChips ids={(formula.pharmacopoeia_process_framework.source as string[] | undefined) ?? []} max={4} />
          </div>
          <p className="text-xs leading-relaxed text-ink/85">{String(formula.pharmacopoeia_process_framework.text ?? '')}</p>
          <Note className="mt-2" tone="warn">{String(formula.pharmacopoeia_process_framework.note ?? '')}</Note>
        </div>
        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">辅料信息（按版本区分）</div>
          <Tabs
            items={VERSION_KEYS.map((versionKey) => {
              const version = formula.excipients_by_version[versionKey.key] as JsonObject | undefined;
              return {
                key: versionKey.key,
                label: versionKey.label,
                children: (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <DataNatureBadge label="说明书公开" />
                      <span>{String(version?.spec ?? '')}</span>
                      <span>· {String(version?.approval_number ?? '')}</span>
                      <span>· {String(version?.standard ?? '')}</span>
                      <SourceChips ids={(version?.source as string[] | undefined) ?? []} max={4} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {((version?.excipients as string[] | undefined) ?? []).map((name) => (
                        <Tag key={name} color={versionKey.target ? 'cyan' : 'default'} className="!m-0">
                          {name}
                        </Tag>
                      ))}
                    </div>
                    {versionKey.target ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-surfaceAlt text-muted">
                            <tr>
                              <th className="px-2 py-2 font-medium">辅料</th>
                              <th className="px-2 py-2 font-medium">作用（专业分析）</th>
                              <th className="px-2 py-2 font-medium">依据</th>
                            </tr>
                          </thead>
                          <tbody>
                            {formula.excipients.map((excipient) => (
                              <tr key={String(excipient.name)} className="border-t border-line align-top">
                                <td className="whitespace-nowrap px-2 py-2 font-medium text-ink">{String(excipient.name)}</td>
                                <td className="px-2 py-2 leading-relaxed text-ink/80">{String(excipient.function ?? '')}</td>
                                <td className="px-2 py-2 leading-relaxed text-muted">
                                  {String(excipient.evidence ?? '')}
                                  <div className="mt-1">
                                    <SourceChips ids={sourceIdsFromText(String(excipient.evidence ?? ''))} max={4} />
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                ),
              };
            })}
          />
          <Note className="mt-2" tone="muted">{String(formula.excipients_by_version.note ?? '')}</Note>
          <Note className="mt-2" tone="info" title="术语解释">
            API（原料药，Active Pharmaceutical Ingredient）指具有药理活性的原料；本品为多组分中药，药材与提取物不是单一化学 API。
            Excipients（药用辅料）是制剂中除活性成分以外的其他成分，用于填充、黏合、矫味、润滑等。
          </Note>
        </div>
        <div className="mt-4 rounded-lg border border-line p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-ink">薄膜包衣</div>
            <SourceChips ids={(formula.coating.evidence as string[] | undefined) ?? []} max={6} />
          </div>
          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
            <div><span className="font-semibold text-muted">包衣类型：</span>{String(formula.coating.type ?? '')}</div>
            <div><span className="font-semibold text-muted">包衣材料：</span>{String(formula.coating.material ?? '')}</div>
            <div><span className="font-semibold text-muted">包衣增重：</span>{String(formula.coating.weight_gain ?? '')}</div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink/80">{String(formula.coating.function_analysis ?? '')}</p>
        </div>
        <Note className="mt-3" tone="warn" title="处方数据缺口">{String(formula.formulation_gaps ?? '')}</Note>
        <Note className="mt-2" tone="warn">{String(formula.commercial_batch_note ?? '')}</Note>
      </SectionCard>

      <SectionCard
        id="product-quality"
        title="药品质量标准与质量控制"
        subtitle="药典标准、注册标准与企业内控标准是不同层级；药典已核对，注册标准全文与企业内控尚未取得。"
        extra={<SourceChips ids={(quality.source_ids as string[] | undefined) ?? []} max={8} />}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <KpiCard label="法定含量测定指标" value={String(quality.marker ?? '')} hint="橙皮苷（CQA 法定指标，CQA=关键质量属性）" tone="accent" />
          <KpiCard label="0.8g 规格限度（目标）" value={String((quality.marker_limit as Record<string, string> | undefined)?.['0.8g'] ?? '')} hint="HPLC 法；来源 B-08" />
          <KpiCard label="0.5g 规格限度" value={String((quality.marker_limit as Record<string, string> | undefined)?.['0.5g'] ?? '')} hint="另一批准文号，不与目标规格混用" />
        </div>
        <Note className="mt-3" tone="muted">{String(quality.marker_limit_note ?? '')}</Note>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">药典检验项目（B-08）</div>
            <BulletList items={quality.tests} />
            <div className="mt-3">
              <div className="mb-2 text-sm font-semibold text-ink">CQA 与批次质量控制思路</div>
              <div className="overflow-x-auto">
                <Table<QualityAttribute>
                  rowKey={(record) => String(record.attribute)}
                  columns={qaColumns}
                  dataSource={qualityAttributes}
                  pagination={false}
                  size="small"
                  scroll={{ x: 760 }}
                />
              </div>
              <Note className="mt-2" tone="warn">{String(quality.quality_attributes_note ?? '')}</Note>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <div className="mb-2 text-sm font-semibold text-ink">橙皮苷含量测定方法（专业术语）</div>
              <div className="rounded-lg bg-surfaceAlt/50 p-3 text-xs leading-relaxed text-ink/85">
                <strong>HPLC</strong>（高效液相色谱）：{String(quality.marker_method ?? '')}
              </div>
              <div className="mt-1 text-[11px] text-muted">{String(quality.marker_method_note ?? '')}</div>
            </div>
            <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
              <div className="mb-1.5 text-xs font-semibold text-ink">标准层级</div>
              <div className="space-y-2 text-xs leading-relaxed text-ink/85">
                {Object.entries(standards)
                  .filter(([key]) => key !== 'note')
                  .map(([key, item]) => (
                    <div key={key}>
                      <div className="font-medium">{String(item.name ?? key)}</div>
                      <div className="text-[11px] text-muted">
                        {item.applies_to ? `适用：${String(item.applies_to)}；` : ''}
                        {item.status ? String(item.status) : ''}
                      </div>
                    </div>
                  ))}
              </div>
              <Note className="mt-2" tone="muted">{String(standards.note ?? '')}</Note>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold text-ink">药典品种正文未单列项目</div>
              <BulletList items={(quality.not_specified_in_monograph as string[] | undefined) ?? []} />
            </div>
            <Note tone="warn">{String(quality.evidence_status ?? '')}</Note>
            <Note tone="muted">{String(quality.quality_note ?? '')}</Note>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="product-stability"
        title="药学研究：药理、稳定性与生物药剂学"
        subtitle="区分标签/备案信息、公开研究数据与专业分析；专业分析不是企业数据或已验证结论。"
        extra={
          <SourceChips
            ids={[
              ...((product.pharmacology.source_ids as string[] | undefined) ?? []),
              ...((product.stability.source_ids as string[] | undefined) ?? []),
              ...((product.biopharmaceutics.source_ids as string[] | undefined) ?? []),
            ]}
            max={8}
          />
        }
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="rounded-lg border border-line p-4">
            <div className="mb-2 text-sm font-semibold text-ink">中医功能与物质基础</div>
            <p className="text-xs leading-relaxed text-ink/85">{String(product.pharmacology.tcm_function ?? '')}</p>
            <p className="mt-2 text-xs leading-relaxed text-ink/85">{String(product.pharmacology.composition_analysis ?? '')}</p>
            <div className="mt-3 rounded bg-surfaceAlt/60 p-2.5 text-[11px] leading-relaxed text-muted">
              <div className="font-semibold text-ink">现代研究证据（{String(product.pharmacology.modern_evidence?.study ?? '')}）</div>
              <div className="mt-1">{String(product.pharmacology.modern_evidence?.findings ?? '')}</div>
              <div className="mt-1">{String(product.pharmacology.modern_evidence?.limits ?? '')}</div>
            </div>
          </div>
          <div className="rounded-lg border border-line p-4">
            <div className="mb-2 text-sm font-semibold text-ink">稳定性</div>
            <div className="space-y-2 text-xs leading-relaxed text-ink/85">
              <div><span className="font-semibold text-muted">标签/备案：</span>{String(product.stability.label_statement ?? '')}</div>
              <div><span className="font-semibold text-muted">公开数据：</span>{String(product.stability.public_data ?? '')}</div>
              <div><span className="font-semibold text-muted">研究需求：</span>{String(product.stability.research_needed ?? '')}</div>
            </div>
            <Note className="mt-2" tone="warn">{String(product.stability.evidence_status ?? '')}</Note>
            <div className="mt-2 text-[11px] leading-relaxed text-muted">{String(product.stability.professional_analysis ?? '')}</div>
          </div>
          <div className="rounded-lg border border-line p-4">
            <div className="mb-2 text-sm font-semibold text-ink">生物药剂学</div>
            <div className="space-y-2 text-xs leading-relaxed text-ink/85">
              <div><span className="font-semibold text-muted">给药途径：</span>{String(product.biopharmaceutics.route ?? '')}</div>
              <div><span className="font-semibold text-muted">溶出与释放：</span>{String(product.biopharmaceutics.dissolution ?? '')}</div>
              <div><span className="font-semibold text-muted">生物利用度：</span>{String(product.biopharmaceutics.bioavailability ?? '')}</div>
              <div><span className="font-semibold text-muted">可咀嚼设计：</span>{String(product.biopharmaceutics.chewable_design ?? '')}</div>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="product-market"
        title="产品产销量、竞品与研究文献"
        subtitle="2025 年“万盒”口径为多规格、多包装混合披露，不能换算为片数；竞品与文献只作对照。"
        extra={<SourceChips ids={(product.market.source_ids as string[] | undefined) ?? []} max={8} />}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <KpiCard label="2025 生产量" value={`${product.market.production_2025_wan_boxes} 万盒`} hint={`同比 ${product.market.production_yoy_pct}%`} />
          <KpiCard label="2025 销售量" value={`${product.market.sales_2025_wan_boxes} 万盒`} hint={`同比 ${product.market.sales_yoy_pct}%`} />
          <KpiCard label="2025 库存量" value={`${product.market.inventory_2025_wan_boxes} 万盒`} hint={`同比 ${product.market.inventory_yoy_pct}%`} />
          <KpiCard label="市场地位（企业引述）" value="品类榜首线索" hint="连续22年榜单，依据企业申报" tone="accent" />
          <KpiCard label="境外注册" value="澳门注册" hint="2026年，收入贡献未公开" />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-xs leading-relaxed md:grid-cols-2">
          <Note tone="muted">{String(product.market.product_family_note ?? '')}</Note>
          <Note tone="muted">{String(product.market.packaging_structure_2025_label ?? '')}</Note>
        </div>
        <Note className="mt-2" tone="warn">{String(product.market.note ?? '')}</Note>
        <div className="mt-4 grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">竞品对照</div>
            <div className="overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => String(record.company)}
                columns={competitorColumns}
                dataSource={(competitor.items as JsonObject[]) ?? []}
                pagination={false}
                size="small"
                scroll={{ x: 700 }}
              />
            </div>
            <Note className="mt-2" tone="muted">{String(competitor.note ?? '')}</Note>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">文献与专利</div>
            <div className="overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => String(record.id)}
                columns={literatureColumns}
                dataSource={(literature.items as JsonObject[]) ?? []}
                pagination={false}
                size="small"
                scroll={{ x: 860 }}
              />
            </div>
            <Note className="mt-2" tone="muted">{String(literature.note ?? '')}</Note>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="product-gaps"
        title="阶段研究结论与数据缺口"
        subtitle="保留阶段3原文：不能下的结论不因前端展示而被弱化。"
        extra={<SourceChips ids={(stage3.source_ids as string[] | undefined) ?? []} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">主要发现</div>
            <BulletList items={(stage3.key_findings as string[] | undefined) ?? []} />
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">未决问题</div>
            <BulletList items={(stage3.unresolved as string[] | undefined) ?? []} tone="muted" />
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">不能下的结论</div>
            <BulletList items={(stage3.cannot_conclude as string[] | undefined) ?? []} tone="danger" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          阶段3新增来源
          <SourceChips ids={(stage3.new_sources as string[] | undefined) ?? []} max={10} />
        </div>
      </SectionCard>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        药品模块全部来源（{product.source_ids.length} 条）
        <SourceChips ids={product.source_ids} max={8} />
      </div>
    </div>
  );
}
