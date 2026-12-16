import { useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Input, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DownloadOutlined, LinkOutlined, SearchOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceGradeTag } from '../components/SourceGradeTag';
import { SourceChips } from '../components/SourceChips';
import { DataNatureBadge } from '../components/DataNatureBadge';
import { useResearch } from '../services/dataContext';
import { useGlobalFilters } from '../services/globalFilters';
import { useSourceDrawer } from '../services/sourceDrawerContext';
import {
  filterSourceList,
  normalizeFilters,
  EMPTY_SOURCE_FILTERS,
  type SourceFilters,
} from '../services/sourceFilters';
import {
  collectYears,
  credibilityTier,
  CREDIBILITY_TIERS,
  publishedYear,
  VERIFICATION_OPTIONS,
  type VerificationState,
} from '../services/sourceStats';
import { buildSourcesCsv } from '../services/exports';
import { downloadCsv } from '../utils/csv';
import { gradeDonutOption, verificationBarOption } from '../charts/options';
import type { EvidenceGrade, SourceRecord } from '../types/data';
import { GRADE_ORDER } from '../services/grades';

const TIER_INDEX = Object.fromEntries(CREDIBILITY_TIERS.map((tier, index) => [tier, index]));
const GRADE_INDEX = Object.fromEntries(GRADE_ORDER.map((grade, index) => [grade, index]));

function sortableSourceId(id: string): string {
  const [letter, num] = id.split('-');
  return `${letter}-${String(num).padStart(3, '0')}`;
}

export default function EvidencePage() {
  const { message } = App.useApp();
  const { data, sourceStats, sourceIndex, gradeMeta } = useResearch();
  const { filters: globalFilters, clearFilters } = useGlobalFilters();
  const { openSource } = useSourceDrawer();
  const [searchParams, setSearchParams] = useSearchParams();
  const sources = data.sources.sources;
  const gradeParam = searchParams.get('grade');
  const idParam = searchParams.get('id');

  const [local, setLocal] = useState<SourceFilters>(() => {
    const base = normalizeFilters(globalFilters);
    if (gradeParam && /^[A-G]$/.test(gradeParam)) {
      return { ...base, grades: [gradeParam as EvidenceGrade] };
    }
    return base;
  });
  const [search, setSearch] = useState('');
  const prevGlobalRef = useRef(globalFilters);
  const prevGradeRef = useRef(gradeParam);
  const prevIdRef = useRef(idParam);

  useEffect(() => {
    if (prevGlobalRef.current !== globalFilters) {
      prevGlobalRef.current = globalFilters;
      setLocal(normalizeFilters(globalFilters));
    }
  }, [globalFilters]);

  useEffect(() => {
    if (prevGradeRef.current !== gradeParam) {
      prevGradeRef.current = gradeParam;
      if (gradeParam && /^[A-G]$/.test(gradeParam)) {
        setLocal((current) => ({ ...current, grades: [gradeParam as EvidenceGrade] }));
      }
    }
  }, [gradeParam]);

  useEffect(() => {
    if (prevIdRef.current !== idParam) {
      prevIdRef.current = idParam;
      if (idParam) openSource(idParam);
    }
  }, [idParam, openSource]);

  // Open a source when arriving from a search result or another page.
  useEffect(() => {
    if (idParam) openSource(idParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const years = useMemo(() => {
    const list = collectYears(sources);
    if (sources.some((source) => !publishedYear(source.published))) list.push('未注明年份');
    return list;
  }, [sources]);
  const publishers = useMemo(
    () => [...new Set(sources.map((source) => source.publisher).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')),
    [sources],
  );
  const tierCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const source of sources) {
      const tier = credibilityTier(source.credibility);
      counts.set(tier, (counts.get(tier) ?? 0) + 1);
    }
    return counts;
  }, [sources]);

  const filtered = useMemo(
    () => filterSourceList(sources, local, sourceIndex, search),
    [sources, local, sourceIndex, search],
  );

  const gradeOption = useMemo(() => gradeDonutOption(gradeMeta, sourceStats), [gradeMeta, sourceStats]);
  const verificationOption = useMemo(() => verificationBarOption(sourceStats), [sourceStats]);

  const moduleLabelsFor = (source: SourceRecord): string[] =>
    [...new Set((sourceIndex.bySource.get(source.id) ?? []).map((citation) => citation.moduleLabel))];

  const exportFiltered = () => {
    const file = buildSourcesCsv(filtered, sourceIndex);
    downloadCsv(file.filename, file.content);
    message.success(`已导出当前筛选结果，共 ${file.rowCount} 条来源`);
  };
  const exportAll = () => {
    const file = buildSourcesCsv(sources, sourceIndex);
    downloadCsv('来源台账_全部来源.csv', file.content);
    message.success(`已导出全部来源，共 ${file.rowCount} 条`);
  };

  const clearAll = () => {
    setLocal(normalizeFilters(EMPTY_SOURCE_FILTERS));
    setSearch('');
    clearFilters();
    const next = new URLSearchParams(searchParams);
    next.delete('grade');
    setSearchParams(next, { replace: true });
  };

  const recordCountForModule = (moduleId: string) => sourceIndex.byModule.get(moduleId) ?? 0;

  const columns: ColumnsType<SourceRecord> = [
    {
      title: '来源 ID',
      dataIndex: 'id',
      key: 'id',
      width: 82,
      fixed: 'left',
      sorter: (a, b) => sortableSourceId(a.id).localeCompare(sortableSourceId(b.id)),
      render: (value: string) => <span className="font-mono text-xs font-semibold text-accent-dark">{value}</span>,
    },
    {
      title: '来源标题 / 发布机构',
      dataIndex: 'title',
      key: 'title',
      width: 360,
      sorter: (a, b) => a.title.localeCompare(b.title, 'zh-Hans-CN'),
      render: (value: string, record) => (
        <div>
          <div className="text-xs font-medium leading-relaxed text-ink">{value}</div>
          <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{record.publisher || '未注明发布机构'}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
            {record.url ? (
              <a
                href={record.url}
                target="_blank"
                rel="noreferrer"
                className="text-accent-dark hover:underline"
                onClick={(event) => event.stopPropagation()}
              >
                <LinkOutlined /> 原始链接
              </a>
            ) : null}
            {record.local_file ? (
              <span className="text-muted">
                本地证据：{record.local_file.split('/').pop()}
              </span>
            ) : (
              <span className="text-muted">无本地证据文件</span>
            )}
          </div>
        </div>
      ),
    },
    {
      title: '证据等级',
      dataIndex: 'type',
      key: 'type',
      width: 98,
      sorter: (a, b) => (GRADE_INDEX[a.type] ?? 99) - (GRADE_INDEX[b.type] ?? 99),
      render: (value: EvidenceGrade, record) => (
        <div>
          <SourceGradeTag grade={value} showLabel={false} />
          <div className="mt-1 text-[10px] leading-tight text-muted">{record.type_label}</div>
        </div>
      ),
    },
    {
      title: '发布时间',
      dataIndex: 'published',
      key: 'published',
      width: 110,
      sorter: (a, b) => (publishedYear(a.published) ?? '0000').localeCompare(publishedYear(b.published) ?? '0000'),
      render: (value: string, record) => (
        <div>
          <div className="text-xs text-ink">{value || '未注明'}</div>
          {record.period ? <div className="mt-0.5 text-[10px] leading-tight text-muted">期间：{record.period}</div> : null}
        </div>
      ),
    },
    {
      title: '可信度',
      dataIndex: 'credibility',
      key: 'credibility',
      width: 96,
      sorter: (a, b) =>
        (TIER_INDEX[credibilityTier(a.credibility)] ?? 99) - (TIER_INDEX[credibilityTier(b.credibility)] ?? 99),
      render: (value: string) => (
        <span
          className="inline-flex rounded bg-surfaceAlt px-1.5 py-0.5 text-[11px] font-medium text-ink/80"
          title={value}
        >
          {credibilityTier(value)}
        </span>
      ),
    },
    {
      title: '核实状态',
      key: 'verification',
      width: 150,
      render: (_: unknown, record) => (
        <div className="space-y-1">
          <div>
            <Tag color={record.desk_checked ? 'success' : 'default'} className="!m-0 !text-[10px]">
              {record.desk_checked ? '页面级已核对' : '未做页面级核对'}
            </Tag>
          </div>
          <div>
            <Tag color={record.human_checked ? 'success' : 'default'} className="!m-0 !text-[10px]">
              {record.human_checked ? '人工已复核' : '未人工复核'}
            </Tag>
          </div>
          <div>
            <Tag color={record.field_checked ? 'success' : 'default'} className="!m-0 !text-[10px]">
              {record.field_checked ? '现场已核实' : '现场未核实'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: '被引用模块',
      key: 'modules',
      width: 170,
      render: (_: unknown, record) => {
        const labels = moduleLabelsFor(record);
        const citations = sourceIndex.bySource.get(record.id)?.length ?? 0;
        return (
          <div>
            <div className="text-[11px] text-muted">共 {citations} 处引用</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {labels.slice(0, 3).map((label) => (
                <span key={label} className="rounded bg-surfaceAlt px-1.5 py-0.5 text-[10px] text-muted">
                  {label}
                </span>
              ))}
              {labels.length > 3 ? (
                <span className="rounded bg-surfaceAlt px-1.5 py-0.5 text-[10px] text-muted">+{labels.length - 3}</span>
              ) : null}
            </div>
          </div>
        );
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 80,
      fixed: 'right',
      render: (_: unknown, record) => (
        <Button
          type="link"
          size="small"
          onClick={(event) => {
            event.stopPropagation();
            openSource(record.id);
          }}
        >
          详情
        </Button>
      ),
    },
  ];

  const handleGradeChartClick = (params: unknown) => {
    const index = (params as { dataIndex: number }).dataIndex;
    const grade = gradeMeta[index]?.grade;
    if (grade) setLocal((current) => ({ ...current, grades: [grade] }));
  };

  const localIsEmpty =
    !local.moduleId &&
    local.grades.length === 0 &&
    local.credibility.length === 0 &&
    local.verification.length === 0 &&
    local.years.length === 0 &&
    local.publishers.length === 0 &&
    !search;

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 H · 来源与可信度"
        title="来源台账与证据中心"
        description="基于 sources.json 的完整来源数据库：搜索、筛选、查看详情、反向追溯与 CSV 导出；全部统计从真实数据实时计算，不写死。"
        actions={
          <>
            <Button icon={<DownloadOutlined />} onClick={exportAll}>
              导出全部来源 CSV
            </Button>
            <SourceChips ids={sources.map((source) => source.id)} max={6} label="来源台账" />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <KpiCard label="来源总数" value={sourceStats.total} hint="A—G 七类证据" tone="accent" />
        <KpiCard label="文件/页面级已核对" value={sourceStats.deskChecked} hint={`未核对 ${sourceStats.deskUnchecked} 条`} tone="ok" />
        <KpiCard label="人工已复核" value={sourceStats.humanChecked} hint="项目组来源台账复查" tone="info" />
        <KpiCard label="现场已核实" value={sourceStats.fieldChecked} hint="阶段6略过" tone={sourceStats.fieldChecked === 0 ? 'warn' : 'ok'} />
        <KpiCard label="资料缺口" value={sourceStats.gapCount} hint="G 类 / 缺口台账" />
        <KpiCard label="有本地证据" value={sourceStats.withLocalFile} hint={`无本地证据 ${sourceStats.withoutLocalFile} 条`} />
        <KpiCard label="发布机构" value={sourceStats.publisherCount} hint={`覆盖 ${sourceStats.yearCount} 个发布年份`} />
      </div>

      <Note tone="muted" title="来源台账说明（原文摘录）">{data.sources.note}</Note>

      {data.sources.human_review ? (
        <Note tone="info" title="人工复查口径">
          {data.sources.human_review.completed_at} 由{data.sources.human_review.reviewer}复查：{data.sources.human_review.result}；
          人工已复核 {data.sources.human_review.sources_human_checked} 条，现场核实 {data.sources.human_review.sources_field_checked} 条。
          {data.sources.human_review.note}
        </Note>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard title="证据等级分布" subtitle="点击扇区可按该等级筛选来源列表。">
          <EChart option={gradeOption} height={320} onEvents={{ click: handleGradeChartClick }} />
          <div className="chart-caption">
            来源总数 {sourceStats.total} 条；A {sourceStats.byType.A}、B {sourceStats.byType.B}、C {sourceStats.byType.C}、D {sourceStats.byType.D}、E {sourceStats.byType.E}、F {sourceStats.byType.F}、G {sourceStats.byType.G}。
          </div>
        </SectionCard>
        <SectionCard title="核实状态总览" subtitle="文件/页面级核对、人工复核、现场核实三个维度分别统计。">
          <EChart option={verificationOption} height={220} />
          <div className="chart-caption">
            已核对 {sourceStats.deskChecked} / 未核对 {sourceStats.deskUnchecked}；人工复核 {sourceStats.humanChecked}；现场核实 {sourceStats.fieldChecked}。
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="来源筛选与列表"
        subtitle="搜索、按模块/等级/可信度/发布机构/年份/核实状态筛选；点击任意行打开来源详情与反向追溯。"
        extra={
          <div className="flex flex-wrap gap-2">
            <Button onClick={clearAll} disabled={localIsEmpty && !globalFilters.grades.length}>
              清除全部
            </Button>
            <Button type="primary" icon={<DownloadOutlined />} onClick={exportFiltered}>
              导出筛选结果（{filtered.length}）
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="md:col-span-2 xl:col-span-4">
            <div className="field-label">搜索来源</div>
            <Input
              allowClear
              prefix={<SearchOutlined className="text-muted" />}
              placeholder="搜索来源 ID、标题、发布机构、关键陈述、可信度或核对说明"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div>
            <div className="field-label">研究模块（H 台账户全部）</div>
            <Select
              allowClear
              className="w-full"
              placeholder="全部模块"
              value={local.moduleId}
              onChange={(value) => setLocal((current) => ({ ...current, moduleId: value }))}
              options={data.project.modules.map((module) => ({
                value: module.id,
                label: `${module.letter} ${module.label}（${module.id === 'sources' ? sourceStats.total : recordCountForModule(module.id)}）`,
              }))}
            />
          </div>
          <div>
            <div className="field-label">证据等级（多选，任一满足）</div>
            <Select
              mode="multiple"
              allowClear
              className="w-full"
              placeholder="全部证据等级"
              value={local.grades}
              onChange={(value: EvidenceGrade[]) => setLocal((current) => ({ ...current, grades: value }))}
              options={gradeMeta.map((meta) => ({
                value: meta.grade,
                label: `${meta.grade} ${meta.label}（${sourceStats.byType[meta.grade]}）`,
              }))}
            />
          </div>
          <div>
            <div className="field-label">可信度（多选，任一满足）</div>
            <Select
              mode="multiple"
              allowClear
              className="w-full"
              placeholder="全部可信度"
              value={local.credibility}
              onChange={(value: string[]) => setLocal((current) => ({ ...current, credibility: value }))}
              options={CREDIBILITY_TIERS.filter((tier) => tierCounts.has(tier)).map((tier) => ({
                value: tier,
                label: `${tier}（${tierCounts.get(tier) ?? 0}）`,
              }))}
            />
          </div>
          <div>
            <div className="field-label">发布机构（多选，任一满足）</div>
            <Select
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="label"
              className="w-full"
              placeholder="全部发布机构"
              value={local.publishers}
              onChange={(value: string[]) => setLocal((current) => ({ ...current, publishers: value }))}
              options={publishers.map((publisher) => ({ value: publisher, label: publisher }))}
              maxTagCount="responsive"
            />
          </div>
          <div>
            <div className="field-label">发布年份（多选，任一满足）</div>
            <Select
              mode="multiple"
              allowClear
              className="w-full"
              placeholder="全部年份"
              value={local.years}
              onChange={(value: string[]) => setLocal((current) => ({ ...current, years: value }))}
              options={years.map((year) => ({ value: year, label: year }))}
            />
          </div>
          <div>
            <div className="field-label">核实状态（多选，需同时满足）</div>
            <Select
              mode="multiple"
              allowClear
              className="w-full"
              placeholder="全部核实状态"
              value={local.verification}
              onChange={(value: VerificationState[]) => setLocal((current) => ({ ...current, verification: value }))}
              options={VERIFICATION_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
            />
          </div>
          <div className="md:col-span-2 xl:col-span-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <DataNatureBadge label="当前筛选" />
              显示 <strong className="text-ink">{filtered.length}</strong> / {sources.length} 条来源
              {globalFilters.grades.length || globalFilters.credibility.length || globalFilters.verification.length || globalFilters.years.length ? (
                <span className="text-amber-700">（已应用全局筛选；清除将恢复全部来源）</span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <Table<SourceRecord>
            rowKey={(record) => record.id}
            columns={columns}
            dataSource={filtered}
            size="small"
            scroll={{ x: 1220 }}
            pagination={{ pageSize: 12, showSizeChanger: true, showTotal: (total) => `共 ${total} 条来源` }}
            onRow={(record) => ({
              onClick: () => openSource(record.id),
              style: { cursor: 'pointer' },
            })}
            locale={{
              emptyText: (
                <div className="py-8 text-sm text-muted">
                  没有符合条件的来源。
                  <Button type="link" onClick={clearAll}>
                    清除筛选
                  </Button>
                </div>
              ),
            }}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="数据缺口台账"
        subtitle="G 类来源与来源台账缺口不隐藏，按资料缺口明确展示；D-01 为空占位，现场核实 0 条。"
        extra={<DataNatureBadge label="资料缺口 G" />}
      >
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.sources.gaps.map((gap) => {
            const match = /^([A-G]-\d{2})\s*(.*)$/.exec(gap);
            const id = match?.[1];
            return (
              <div key={gap} className="flex items-start gap-2 rounded-lg border border-dashed border-line bg-surfaceAlt/35 p-3 text-xs leading-relaxed">
                <div className="min-w-0 flex-1">{gap}</div>
                {id ? <SourceChips ids={[id]} max={2} /> : null}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          D 类现场占位
          <SourceChips ids={['D-01']} max={2} />
          <span>阶段6略过，D-01 为空占位，不代表已取得现场数据。</span>
        </div>
      </SectionCard>
    </div>
  );
}
