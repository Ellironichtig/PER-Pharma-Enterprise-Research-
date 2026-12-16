import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Input, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { BulletList } from '../components/BulletList';
import { DataNatureBadge } from '../components/DataNatureBadge';
import { useResearch } from '../services/dataContext';
import { useFocusParam } from '../hooks/useFocusParam';
import { qualityStatusOption } from '../charts/options';
import { qualityStatusColor } from '../charts/theme';
import type { JsonObject, QualityElement } from '../types/data';

const SYSTEM_LABELS: Array<[string, string]> = [
  ['strategy', '质量战略'],
  ['model', '质量管理模式'],
  ['organization', '质量组织与责任体系'],
  ['risk_tools', '质量风险管理工具'],
  ['complaint_capa', '投诉与 CAPA（纠正和预防措施）'],
  ['recall', '产品召回'],
  ['supplier_management', '供应商管理'],
  ['training', '培训'],
  ['certifications', '体系认证与检查'],
  ['self_inspection', '自检'],
  ['annual_quality_review', '年度质量回顾'],
  ['supplier_audit', '供应商现场审计'],
  ['entrusted_production', '委托生产与委托检验'],
];

const INSPECTION_SUMMARY_LABELS: Array<[string, string]> = [
  ['latest_public_inspection', '最近公开检查'],
  ['2024_inspection', '2024 年检查'],
  ['2019_certificate', '2019 年 GMP 证书'],
  ['tablet_line_status', '片剂线 / C 线状态'],
  ['conclusion', '结论'],
];

export default function QualityPage() {
  useFocusParam('focus');
  const { data } = useResearch();
  const { quality, visit } = data;
  const system = quality.company_quality_system;
  const [searchParams, setSearchParams] = useSearchParams();
  const elementParam = searchParams.get('element');
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [elementSearch, setElementSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (elementParam && quality.element_matrix.some((item) => item.element === elementParam)) {
      setSelectedElement(elementParam);
    }
  }, [elementParam, quality.element_matrix]);

  const selectElement = (element: string | null) => {
    setSelectedElement(element);
    const next = new URLSearchParams(searchParams);
    if (element) next.set('element', element);
    else next.delete('element');
    setSearchParams(next, { replace: true });
  };

  const current = selectedElement
    ? quality.element_matrix.find((item) => item.element === selectedElement)
    : undefined;

  const statuses = useMemo(
    () => [...new Set(quality.element_matrix.map((item) => item.status))],
    [quality.element_matrix],
  );

  const filteredElements = useMemo(() => {
    const query = elementSearch.trim().toLowerCase();
    return quality.element_matrix.filter((element) => {
      if (statusFilter !== 'all' && element.status !== statusFilter) return false;
      if (!query) return true;
      return [element.element, element.normative_requirement, element.public_evidence, element.gap, element.field_question]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [quality.element_matrix, elementSearch, statusFilter]);

  const elementColumns: ColumnsType<QualityElement> = [
    {
      title: '质量要素',
      dataIndex: 'element',
      key: 'element',
      width: 150,
      fixed: 'left',
      render: (value: string) => <span className="font-medium text-ink">{value}</span>,
    },
    {
      title: '法规要求（应然）',
      dataIndex: 'normative_requirement',
      key: 'normative_requirement',
      width: 260,
      render: (value: string) => <span className="text-xs leading-relaxed text-ink/80">{value}</span>,
    },
    {
      title: '企业公开证据（实然线索）',
      dataIndex: 'public_evidence',
      key: 'public_evidence',
      width: 340,
      render: (value: string) => <span className="text-xs leading-relaxed text-ink/80">{value}</span>,
    },
    {
      title: '证据状态',
      dataIndex: 'status',
      key: 'status',
      width: 170,
      render: (value: string, _record, index) => (
        <span
          className="inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium leading-4"
          style={{ color: qualityStatusColor(value, index), backgroundColor: `${qualityStatusColor(value, index)}14` }}
        >
          {value}
        </span>
      ),
    },
    {
      title: '来源',
      key: 'source',
      width: 170,
      render: (_: unknown, record) => <SourceChips ids={record.source_ids} max={5} />,
    },
  ];

  const inspectionColumns: ColumnsType<JsonObject> = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 120 },
    { title: '检查类型', dataIndex: 'type', key: 'type', width: 120 },
    { title: '范围', dataIndex: 'scope', key: 'scope' },
    { title: '结果', dataIndex: 'result', key: 'result', width: 150 },
    { title: '限制说明', dataIndex: 'limitation', key: 'limitation', width: 220 },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 90,
      render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} />,
    },
  ];

  const negativeColumns: ColumnsType<JsonObject> = [
    { title: '年度', dataIndex: 'year', key: 'year', width: 70 },
    { title: '公告', dataIndex: 'announcement', key: 'announcement' },
    { title: '核对结果', dataIndex: 'finding', key: 'finding' },
    { title: '限制', dataIndex: 'caveat', key: 'caveat', width: 220 },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 90,
      render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} />,
    },
  ];

  const filingColumns: ColumnsType<JsonObject> = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 110 },
    { title: '批准文号', dataIndex: 'approval_number', key: 'approval_number', width: 120 },
    { title: '备案', dataIndex: 'filing', key: 'filing' },
    { title: '备案号', dataIndex: 'record', key: 'record', width: 150 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 80,
      render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} />,
    },
  ];

  const gapCount = quality.element_matrix.filter((item) => item.status.includes('缺口')).length;
  const statusOption = useMemo(() => qualityStatusOption(quality.element_matrix), [quality.element_matrix]);

  // Normative flow: element names and sources are taken from element_matrix.
  const flowSteps = useMemo(() => {
    const find = (name: string) => quality.element_matrix.find((element) => element.element === name);
    const make = (title: string, names: string[]) => {
      const matched = names.map(find).filter((item): item is QualityElement => Boolean(item));
      const ids = [...new Set(matched.flatMap((item) => item.source_ids))];
      return { title, names, sourceIds: ids };
    };
    return [
      make('物料与供应商', ['物料与产品', '供应商管理']),
      make('生产管理', ['生产管理']),
      make('质量控制（QC）', ['质量控制（QC）']),
      make('质量保证（QA）', ['质量保证与质量方针', '质量风险管理']),
      make('批记录审核与放行', ['批生产记录', '质量受权人与产品放行']),
    ];
  }, [quality.element_matrix]);

  const loopSteps = useMemo(() => {
    const find = (name: string) => quality.element_matrix.find((element) => element.element === name);
    return ['确认与验证', '偏差管理', 'CAPA', '变更控制'].map((name) => {
      const item = find(name);
      return { title: name, sourceIds: item?.source_ids ?? [] };
    });
  }, [quality.element_matrix]);

  const kpis = (system.quality_kpis_2025 as Array<Record<string, string>> | undefined) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 E · GMP 质量"
        title="GMP 与质量管理：法规要求与企业公开证据"
        description={`GMP（药品生产质量管理规范）研究：${quality.framing}`}
        actions={<SourceChips ids={quality.source_ids} max={6} label="本模块来源" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        <KpiCard label="GMP 质量要素" value={quality.element_matrix.length} hint="法规要求与企业证据逐项对照" tone="accent" />
        <KpiCard label="明确证据缺口" value={gapCount} hint="状态含“缺口”的要素" tone="warn" />
        <KpiCard label="质量风险链" value={quality.risk_chain.length} hint="工序 → 风险 → 质量影响 → 控制" />
        <KpiCard label="公开检查记录" value={quality.inspection_history.length} hint="含历史 GMP 证书与限制" />
        <KpiCard label="法规/指南" value={quality.regulations.length} hint="GMP 规范、附录、新规等" />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Note tone="info" title="证据较强的公开信息">{String(quality.evidence_summary.strong ?? '')}</Note>
        <Note tone="warn" title="证据较弱/缺口">{String(quality.evidence_summary.weak ?? '')}</Note>
        <Note tone="muted" title="总体说明">{String(quality.evidence_summary.note ?? '')}</Note>
      </div>

      <SectionCard
        id="quality-system"
        title="企业质量体系公开线索"
        subtitle="体系性披露与执行证据分开看；质量绩效多为企业自报，未经独立审计。"
        extra={<SourceChips ids={(system.source_ids as string[] | undefined) ?? []} max={10} />}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {SYSTEM_LABELS.map(([key, label]) => (
            <div key={key} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
              <div className="text-xs font-semibold text-ink">{label}</div>
              <div className="mt-1 text-xs leading-relaxed text-ink/85">{String(system[key] ?? '未公开')}</div>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold text-ink">数字化质量相关披露</div>
          <BulletList items={(system.digital_quality as string[] | undefined) ?? []} />
          {system.digital_quality_note ? <Note className="mt-2" tone="muted">{String(system.digital_quality_note)}</Note> : null}
        </div>

        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold text-ink">2025 年质量 KPI（企业自报）</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="rounded-lg border border-line bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[11px] text-muted">{kpi.label}</div>
                  <DataNatureBadge label={kpi.type ?? '企业自报'} />
                </div>
                <div className="mt-1 text-base font-semibold text-ink">{kpi.value}</div>
              </div>
            ))}
          </div>
        </div>

        {system.key_personnel ? (
          <div className="mt-4 rounded-lg border border-line bg-surfaceAlt/40 p-3">
            <div className="mb-2 text-xs font-semibold text-ink">现行许可证关键人员</div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(system.key_personnel as Record<string, unknown>)
                .filter(([key]) => key !== 'source' && key !== 'note')
                .map(([key, value]) => (
                  <Tag key={key} className="!m-0">
                    {({ legal_representative: '法定代表人', enterprise_head: '企业负责人', quality_head: '质量负责人', quality_authorized_person: '质量受权人', production_head: '生产负责人' } as Record<string, string>)[key] ?? key}
                    ：{String(value)}
                  </Tag>
                ))}
            </div>
            {system.key_personnel.note ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                {String(system.key_personnel.note)}
                <SourceChips ids={[String(system.key_personnel.source ?? '')]} max={2} />
              </div>
            ) : null}
          </div>
        ) : null}
        {system.organization_note ? <Note className="mt-2" tone="muted">{String(system.organization_note)}</Note> : null}
      </SectionCard>

      <SectionCard
        id="quality-matrix"
        title="GMP 质量管理矩阵（22 项要素）"
        subtitle="点击任意行查看法规要求、企业公开证据、数据缺口与建议现场核实问题。"
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              allowClear
              prefix={<SearchOutlined className="text-muted" />}
              placeholder="搜索要素、要求、证据或缺口"
              value={elementSearch}
              onChange={(event) => setElementSearch(event.target.value)}
              className="w-64"
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-52"
              options={[
                { value: 'all', label: '全部证据状态' },
                ...statuses.map((status) => ({ value: status, label: status })),
              ]}
            />
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
          <div className="overflow-x-auto">
            <Table<QualityElement>
              rowKey={(record) => record.element}
              columns={elementColumns}
              dataSource={filteredElements}
              pagination={{ pageSize: 8, showSizeChanger: false, showTotal: (total) => `共 ${total} 项要素` }}
              size="small"
              scroll={{ x: 1050 }}
              onRow={(record) => ({
                onClick: () => selectElement(record.element),
                style: { cursor: 'pointer' },
              })}
              locale={{ emptyText: '没有匹配的质量要素，请调整搜索或状态筛选。' }}
            />
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">要素证据状态分布</div>
            <EChart option={statusOption} height={360} />
            <div className="chart-caption">状态文本来自 quality.element_matrix[].status，按数量动态统计。</div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="quality-flow"
        title="质量管理流程图（法规通用逻辑示意）"
        subtitle="应然逻辑，不是华润江中实际流程；各环节来源取自对应质量要素的 source_ids。"
        extra={<DataNatureBadge label="法规应然 / 专业示意" />}
      >
        <div className="overflow-x-auto">
          <div className="flex min-w-[820px] items-stretch gap-2">
            {flowSteps.map((step, index) => (
              <div key={step.title} className="flex items-stretch gap-2">
                <div className="flex w-[150px] flex-col rounded-lg border border-line bg-surfaceAlt/50 p-3">
                  <div className="text-xs font-semibold text-ink">{step.title}</div>
                  <div className="mt-1 flex-1 text-[10px] leading-relaxed text-muted">{step.names.join(' / ')}</div>
                  <div className="mt-2">
                    <SourceChips ids={step.sourceIds} max={4} />
                  </div>
                </div>
                {index < flowSteps.length - 1 ? (
                  <div className="flex items-center text-lg text-muted" aria-hidden="true">
                    →
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-dashed border-line bg-surfaceAlt/30 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-ink">反馈闭环（法规通用逻辑）</div>
            <DataNatureBadge label="法规应然 / 专业示意" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {loopSteps.map((step, index) => (
              <div key={step.title} className="flex items-center gap-2">
                <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs">
                  <div className="font-medium text-ink">{step.title}</div>
                  <SourceChips ids={step.sourceIds} max={3} />
                </div>
                {index < loopSteps.length - 1 ? <span className="text-muted">→</span> : null}
              </div>
            ))}
            <span className="text-xs text-muted">← 返回生产管理与质量保证</span>
          </div>
        </div>
        <Note className="mt-3" tone="warn">
          流程图用于解释 GMP 质量管理的通用逻辑与要素关系；企业具体流程、审批路径、批记录与执行记录未公开，不能据此断言企业已按此流程执行。
        </Note>
      </SectionCard>

      <SectionCard
        id="quality-risk-chain"
        title="质量风险链：生产工序 → 质量影响 → 控制"
        subtitle="来自 quality.risk_chain 的专业分析；不是企业文件或已验证结论。"
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {quality.risk_chain.map((chain) => (
            <div key={chain.process} className="rounded-lg border border-line bg-surfaceAlt/35 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{chain.process}</div>
                <SourceChips ids={chain.evidence} max={6} />
              </div>
              <div className="mt-2 space-y-1.5 text-xs leading-relaxed">
                <div><span className="font-semibold text-muted">风险：</span><span className="text-ink/85">{chain.risk}</span></div>
                <div><span className="font-semibold text-muted">质量影响：</span><span className="text-ink/85">{chain.quality_effect}</span></div>
                <div><span className="font-semibold text-muted">控制思路：</span><span className="text-ink/85">{chain.control}</span></div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        id="quality-regulations"
        title="GMP 法规与指南"
        subtitle="法规要求与项目核对状态；不将法规要求直接描述为企业已执行事实。"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {quality.regulations.map((regulation) => (
            <div key={regulation.id} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{regulation.name}</div>
                <SourceChips ids={[regulation.id]} max={2} />
              </div>
              <div className="mt-1 text-xs leading-relaxed text-ink/80">{regulation.relevance}</div>
              <div className="mt-1 text-[11px] text-muted">{regulation.status}</div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        id="quality-license"
        title="许可证、检查历史与 C 线状态"
        subtitle="现行许可证、历史证书与公开检查分别呈现；检查公告未列范围不等于企业未受检。"
        extra={<SafetyCertificateOutlined className="text-accent-dark" />}
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="rounded-lg border border-line p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-ink">现行药品生产许可证</div>
              <SourceChips ids={(quality.current_license.source_ids as string[] | undefined) ?? []} max={6} />
            </div>
            <div className="space-y-1.5 text-xs leading-relaxed text-ink/85">
              {Object.entries(quality.current_license)
                .filter(([key]) => !['source_ids', 'key_personnel', 'change_notes', 'scope', 'c_line_note'].includes(key))
                .map(([key, value]) => (
                  <div key={key}>
                    <span className="font-semibold text-muted">{({ number: '证号', authority: '发证机关', valid_until: '有效期至', issue_date: '发证日期', change_notes: '变更记录' } as Record<string, string>)[key] ?? key}：</span>
                    {String(value ?? '')}
                  </div>
                ))}
              <div><span className="font-semibold text-muted">生产范围：</span>{String(quality.current_license.scope ?? '')}</div>
              {quality.current_license.key_personnel ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(quality.current_license.key_personnel as Record<string, unknown>)
                    .filter(([key]) => !['source', 'note'].includes(key))
                    .map(([key, value]) => (
                      <Tag key={key} className="!m-0">{String(value)}</Tag>
                    ))}
                </div>
              ) : null}
              {quality.current_license.c_line_note ? <Note tone="warn">{String(quality.current_license.c_line_note)}</Note> : null}
            </div>
          </div>

          <div className="space-y-2.5">
            {INSPECTION_SUMMARY_LABELS.map(([key, label]) => (
              <div key={key} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
                <div className="text-xs font-semibold text-ink">{label}</div>
                <div className="mt-1 text-xs leading-relaxed text-ink/85">{String(quality.inspection_status_summary[key] ?? '')}</div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
              检查汇总来源
              <SourceChips ids={(quality.inspection_status_summary.source_ids as string[] | undefined) ?? []} max={10} />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">公开 GMP 检查历史</div>
          <div className="overflow-x-auto">
            <Table<JsonObject>
              rowKey={(record) => JSON.stringify(record)}
              columns={inspectionColumns}
              dataSource={(quality.inspection_history as unknown as JsonObject[]) ?? []}
              pagination={false}
              size="small"
              scroll={{ x: 1000 }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-amber-950">C 线状态</div>
              <SourceChips ids={(quality.c_line_status.source_ids as string[] | undefined) ?? []} max={8} />
            </div>
            <div className="space-y-1.5 text-xs leading-relaxed text-amber-950/90">
              <div><span className="font-semibold">许可证说明：</span>{String(quality.c_line_status.license_note ?? '')}</div>
              <div><span className="font-semibold">2026 年备案：</span>{String(quality.c_line_status['2026_filing'] ?? '')}</div>
              <div><span className="font-semibold">GMP 状态：</span>{String(quality.c_line_status.gmp_status ?? '')}</div>
              <div><span className="font-semibold">车间编号：</span>{String(quality.c_line_status.workshop_number ?? '')}</div>
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">否定性检索记录</div>
            <div className="overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => JSON.stringify(record)}
                columns={negativeColumns}
                dataSource={(quality.negative_searches as unknown as JsonObject[]) ?? []}
                pagination={false}
                size="small"
                scroll={{ x: 760 }}
              />
            </div>
            <Note className="mt-2" tone="warn">阳性/阴性检索均需保留限制：公告未列不等于未检查，未检索到不等于不存在。</Note>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">药品备案与注册变更线索</div>
          <div className="overflow-x-auto">
            <Table<JsonObject>
              rowKey={(record) => JSON.stringify(record)}
              columns={filingColumns}
              dataSource={(quality.regulatory_filings as unknown as JsonObject[]) ?? []}
              pagination={false}
              size="small"
              scroll={{ x: 900 }}
            />
          </div>
          <Note className="mt-2" tone="muted">备案不等于 GMP 符合性；更新后的说明书与标签未取得。</Note>
        </div>
      </SectionCard>

      <SectionCard
        id="quality-product-standards"
        title="产品质量标准、有效期冲突与稳定性"
        subtitle="NMPA/药典标准、注册标准与企业内控标准层级不同；24 个月与 36 个月冲突保留，不自行统一。"
        extra={<SourceChips ids={(quality.product_quality_standards.source_ids as string[] | undefined) ?? []} max={10} />}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            ['目标规格', quality.product_quality_standards.target],
            ['药典标准', quality.product_quality_standards.pharmacopoeia],
            ['企业内控标准', quality.product_quality_standards.internal_control],
            ['有效期冲突', quality.product_quality_standards.shelf_life_conflict],
            ['稳定性数据', quality.product_quality_standards.stability],
            ['说明书标签版本', quality.product_quality_standards.label_version],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
              <div className="text-xs font-semibold text-ink">{String(label)}</div>
              <div className="mt-1 text-xs leading-relaxed text-ink/85">{String(value ?? '')}</div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <div className="mb-2 text-xs font-semibold text-ink">注册标准与版本</div>
          <BulletList
            items={((quality.product_quality_standards.registration_standards as Array<Record<string, unknown>> | undefined) ?? []).map(
              (item) => (
                <span key={JSON.stringify(item)}>
                  {String(item.version ?? '')}：{String(item.standard ?? '')} —— {String(item.status ?? '')}{' '}
                  <SourceChips ids={(item.source_ids as string[] | undefined) ?? []} max={4} />
                </span>
              ),
            )}
          />
        </div>
      </SectionCard>

      <SectionCard
        id="quality-visit"
        title="实地走访与阶段6略过"
        subtitle="项目未取得企业授权、未开展现场走访/访谈/车间观察；D 类现场数据为空。以下为豁免记录与公开复核。"
        extra={<DataNatureBadge label="阶段6略过 / 无现场数据" />}
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-line bg-surfaceAlt/35 p-3.5">
            <div className="text-sm font-semibold text-ink">走访状态</div>
            <div className="mt-1 text-xs leading-relaxed text-ink/85">{visit.status_note}</div>
            <div className="mt-2 text-[11px] text-muted">
              状态：{visit.status}（{visit.status_label}）· D 类现场记录：
              {((visit.stage6?.d_class_records as unknown[] | undefined) ?? []).length} 条
            </div>
          </div>
          <div className="rounded-lg border border-line bg-surfaceAlt/35 p-3.5">
            <div className="text-sm font-semibold text-ink">阶段6记录</div>
            <div className="mt-1 space-y-1.5 text-xs leading-relaxed text-ink/85">
              {Object.entries(visit.stage6 ?? {})
                .filter(([key]) => !['d_class_records', 'cannot_conclude', 'desk_verification'].includes(key))
                .map(([key, value]) => (
                  <div key={key}>
                    <span className="font-semibold text-muted">{({ authorization_status: '授权状态', visit_status: '走访状态', alternatives: '替代安排', next_step: '后续步骤', decision: '项目决定', waiver_note: '豁免说明' } as Record<string, string>)[key] ?? key}：</span>
                    {String(value ?? '')}
                  </div>
                ))}
            </div>
            <div className="mt-2">
              <div className="mb-1 text-[11px] font-semibold text-muted">不能下的结论</div>
              <BulletList items={(visit.stage6?.cannot_conclude as string[] | undefined) ?? []} tone="danger" />
            </div>
          </div>
        </div>
        <Note className="mt-3" tone="warn">
          公开资料复核与否定性检索不能替代现场核实；平台不补造现场数据、批记录、商业 CPP 或企业授权结论。
        </Note>
      </SectionCard>

      <Drawer
        open={Boolean(current)}
        onClose={() => selectElement(null)}
        width="min(700px, 100vw)"
        title={
          current ? (
            <div>
              <div className="text-[11px] font-normal text-muted">GMP 质量要素</div>
              <div className="text-base font-semibold text-ink">{current.element}</div>
            </div>
          ) : (
            '质量要素详情'
          )
        }
      >
        {current ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="inline-flex rounded px-2 py-0.5 text-xs font-medium"
                style={{
                  color: qualityStatusColor(current.status, 0),
                  backgroundColor: `${qualityStatusColor(current.status, 0)}14`,
                }}
              >
                {current.status}
              </span>
              <SourceChips ids={current.source_ids} max={12} />
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">法规要求（应然）</div>
              <p className="rounded-lg bg-surfaceAlt p-3 text-sm leading-relaxed text-ink/85">{current.normative_requirement}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">企业公开证据（实然线索）</div>
              <p className="rounded-lg bg-surfaceAlt p-3 text-sm leading-relaxed text-ink/85">{current.public_evidence}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">数据缺口</div>
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">{current.gap}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">建议现场核实问题（未开展）</div>
              <p className="rounded-lg border border-dashed border-line bg-white p-3 text-sm leading-relaxed text-ink/85">
                {current.field_question}
              </p>
            </div>
            <Note tone="muted">
              本要素的“企业公开证据”为企业公开披露或公开监管信息；未开展现场核实，不能作为企业实际执行的审计结论。
            </Note>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
