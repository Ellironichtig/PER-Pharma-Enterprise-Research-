import { useMemo } from 'react';
import {
  ApartmentOutlined,
  ArrowRightOutlined,
  AuditOutlined,
  ExperimentOutlined,
  SafetyCertificateOutlined,
  DatabaseOutlined,
  TeamOutlined,
  ToolOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { useResearch } from '../services/dataContext';
import { analyzeParameter, summarizeProcess } from '../services/analysis';
import { GRADE_HEX } from '../charts/theme';
import {
  gradeDonutOption,
  moduleCitationOption,
  phaseStatusOption,
  verificationBarOption,
} from '../charts/options';
import { useGlobalFilters } from '../services/globalFilters';

const MODULE_ROUTES: Record<string, string> = {
  overview: '/company',
  product: '/product',
  process: '/process',
  equipment: '/equipment',
  quality: '/quality',
  data: '/data',
  advantage: '/advantages',
  sources: '/sources',
};

const MODULE_COPY: Record<string, string> = {
  overview: '企业身份、基地、许可证、沿革与经营快照',
  product: '健胃消食片处方、辅料、质量标准与说明书',
  process: '工序骨架、CPP/CQA、设备线索与数据缺口',
  equipment: '企业公开设备、行业参考设备与产线映射',
  quality: 'GMP 要素矩阵、检查历史与证据边界',
  data: '财务、产销量、同行比较与行业口径',
  advantage: '优势证据链、评分与置信度',
  sources: '来源台账、核实状态与双向追溯',
};

const MODULE_ICONS: Record<string, JSX.Element> = {
  overview: <TeamOutlined />,
  product: <ExperimentOutlined />,
  process: <ApartmentOutlined />,
  equipment: <ToolOutlined />,
  quality: <SafetyCertificateOutlined />,
  data: <AuditOutlined />,
  advantage: <WarningOutlined />,
  sources: <DatabaseOutlined />,
};

export default function OverviewPage() {
  const {
    data,
    sourceStats,
    sourceIndex,
    gradeMeta,
  } = useResearch();
  const navigate = useNavigate();
  const { filters, setFilters } = useGlobalFilters();

  const { project, company, product, process, equipment, quality, market, advantages, sources } = data;
  const processSummary = useMemo(() => summarizeProcess(process), [process]);
  const parameterGapCount = useMemo(
    () => process.nodes.reduce((sum, node) => sum + node.parameters.filter((parameter) => analyzeParameter(parameter).isGap).length, 0),
    [process],
  );

  const modules = project.modules;
  const overviewIdentity = company.identity;
  const target = product.target;

  const moduleCounts = (moduleId: string): string => {
    switch (moduleId) {
      case 'overview':
        return `${company.bases.length} 个基地 · ${company.timeline.length} 条沿革 · ${company.source_ids.length} 条来源`;
      case 'product':
        return `${product.formula.herbs.length} 味药材 · ${product.product_family.versions.length} 个规格版本 · ${product.quality.tests.length} 项药典检验`;
      case 'process':
        return `${processSummary.nodes} 道工序 · ${processSummary.groups} 个阶段 · ${processSummary.parameters} 项参数`;
      case 'equipment':
        return `${equipment.confirmed_equipment.length} 项企业公开设备 · ${equipment.reference_equipment.length} 项行业参考`;
      case 'quality':
        return `${quality.element_matrix.length} 项 GMP 要素 · ${quality.risk_chain.length} 条质量风险链`;
      case 'data':
        return `${market.products_2025.length} 个产品产销量 · ${market.financial_trend.length} 年财务数据`;
      case 'advantage':
        return `${advantages.items.length} 项优势 · 总体 ${advantages.scoring.overall_score} / 5`;
      case 'sources':
        return `${sourceStats.total} 条来源 · ${sourceStats.deskChecked} 条页面级核对 · ${sourceStats.humanChecked} 条人工复核`;
      default:
        return '';
    }
  };

  const handleGradeClick = (params: unknown) => {
    const index = (params as { dataIndex: number }).dataIndex;
    const grade = gradeMeta[index]?.grade;
    if (!grade) return;
    setFilters({ ...filters, grades: [grade] });
    navigate('/sources');
  };

  const handleModuleClick = (params: unknown) => {
    const index = (params as { dataIndex: number }).dataIndex;
    const reversed = [...modules].reverse();
    const module = reversed[index];
    if (!module) return;
    navigate(MODULE_ROUTES[module.id]);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={`${project.course} · 公开资料版`}
        title="华润江中制药企业研究与生产可视化平台"
        description={project.subtitle}
      />

      <SectionCard
        title="企业基本信息"
        subtitle="研究数据截止日期与研究对象；企业性质、行业与代表产品均来自研究数据。"
        extra={<SourceChips ids={company.source_ids} max={6} label="企业模块来源" />}
      >
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <div className="kpi-label">企业名称</div>
            <div className="mt-1 text-sm font-semibold text-ink">{String(overviewIdentity.name ?? '')}</div>
            <div className="mt-0.5 text-xs text-muted">{String(overviewIdentity.english_name ?? '')}</div>
          </div>
          <div>
            <div className="kpi-label">企业性质</div>
            <div className="mt-1 text-sm font-medium text-ink">{String(overviewIdentity.ownership ?? '')}</div>
            <div className="mt-0.5 text-xs text-muted">实际控制人：{String(overviewIdentity.actual_controller ?? '未注明')}</div>
          </div>
          <div>
            <div className="kpi-label">所属行业</div>
            <div className="mt-1 text-sm font-medium text-ink">{String(overviewIdentity.industry ?? '')}</div>
            <div className="mt-0.5 text-xs text-muted">证券代码：{String(overviewIdentity.stock_code ?? '')}</div>
          </div>
          <div>
            <div className="kpi-label">代表产品</div>
            <div className="mt-1 text-sm font-medium text-ink">
              {String(target.product ?? '')} · {String(target.spec ?? '')}
            </div>
            <div className="mt-0.5 text-xs text-muted">{String(target.approval_number ?? '')}</div>
          </div>
          <div>
            <div className="kpi-label">研究数据截止日期</div>
            <div className="mt-1 font-mono text-sm font-medium text-ink">{project.as_of}</div>
            <div className="mt-0.5 text-xs text-muted">最新报告期：{company.latest_reported_data}</div>
          </div>
        </div>
      </SectionCard>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          label="来源总数"
          value={sourceStats.total}
          hint="A—G 七类证据"
          tone="accent"
          onClick={() => navigate('/sources')}
        />
        <KpiCard
          label="文件/页面级已核对"
          value={sourceStats.deskChecked}
          hint={`未做页面级核对 ${sourceStats.deskUnchecked} 条`}
          tone="ok"
          onClick={() => navigate('/sources')}
        />
        <KpiCard
          label="人工已复核"
          value={sourceStats.humanChecked}
          hint="项目组复查来源台账"
          tone="info"
          onClick={() => navigate('/sources')}
        />
        <KpiCard
          label="现场已核实"
          value={sourceStats.fieldChecked}
          hint="阶段6按决定略过"
          tone="warn"
        />
        <KpiCard
          label="资料缺口"
          value={sourceStats.gapCount}
          hint="G 类来源 / 来源台账缺口"
          tone="default"
          onClick={() => navigate('/sources?grade=G')}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="工艺工序" value={processSummary.nodes} hint={`${processSummary.groups} 个工艺阶段`} />
        <KpiCard
          label="工艺参数条目"
          value={processSummary.parameters}
          hint={`其中未公开/待核实 ${parameterGapCount} 项`}
          tone="accent"
          onClick={() => navigate('/process')}
        />
        <KpiCard
          label="企业公开设备"
          value={`${equipment.confirmed_equipment.length} + ${equipment.reference_equipment.length}`}
          hint="企业公开设备 + 行业参考设备"
          onClick={() => navigate('/equipment')}
        />
        <KpiCard
          label="GMP 质量要素"
          value={quality.element_matrix.length}
          hint={`${quality.risk_chain.length} 条质量风险链`}
          onClick={() => navigate('/quality')}
        />
        <KpiCard
          label="优势评分"
          value={`${advantages.scoring.overall_score} / 5`}
          hint={`置信度：${advantages.scoring.overall_confidence}`}
          tone="accent"
          onClick={() => navigate('/advantages')}
        />
        <KpiCard
          label="2025 年营业收入"
          value={`${company.snapshot_2025.revenue_yi} 亿`}
          hint={`同比 ${company.snapshot_2025.revenue_yoy_pct}%`}
          onClick={() => navigate('/company?focus=company-financials')}
        />
        <KpiCard
          label="健胃消食片产量"
          value={`${market.product_production_2025.jianwei?.production ?? product.market.production_2025_wan_boxes} 万盒`}
          hint="单位为万盒，不可换算片数"
          onClick={() => navigate('/data?focus=data-production')}
        />
        <KpiCard
          label="研究阶段"
          value={`${project.phases.filter((phase) => phase.status === 'done').length} / ${project.phases.length}`}
          hint="已完成阶段；阶段6按决定略过"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard
          title="证据等级分布"
          subtitle="来源台账 A—G 分类；点击扇区可在来源中心按该等级筛选。"
        >
          <EChart
            option={gradeDonutOption(gradeMeta, sourceStats)}
            height={320}
            onEvents={{ click: handleGradeClick }}
          />
          <div className="chart-caption">
            来源数据来自 sources.json；当前共 {sourceStats.total} 条，D 类 {sourceStats.byType.D} 条（D-01 为空占位），G 类{' '}
            {sourceStats.byType.G} 条。
          </div>
        </SectionCard>

        <SectionCard
          title="来源核实状态"
          subtitle="文件/页面级核对、人工复核与现场核实是三个不同维度。"
        >
          <EChart option={verificationBarOption(sourceStats)} height={220} />
          <div className="chart-caption">
            文件/页面级已核对 {sourceStats.deskChecked} 条、未做页面级核对 {sourceStats.deskUnchecked} 条；人工已复核{' '}
            {sourceStats.humanChecked} 条；现场已核实 {sourceStats.fieldChecked} 条。
          </div>
        </SectionCard>

        <SectionCard
          title="研究模块引用来源分布"
          subtitle="各模块直接引用该来源的条数（含来源标识、证据字段与正文提及）；点击条形可进入对应模块。"
        >
          <EChart option={moduleCitationOption(modules, sourceIndex.byModule)} height={330} onEvents={{ click: handleModuleClick }} />
          <div className="chart-caption">
            来源台账模块 H 收录全部 {sourceStats.total} 条来源；其他模块数值为去重后的引用来源数，模块之间可重叠。
          </div>
        </SectionCard>

        <SectionCard title="研究阶段进度" subtitle="阶段状态来自 project.json.phases；阶段6因未获企业授权、未开展现场走访而按决定略过。">
          <EChart option={phaseStatusOption(project.phases)} height={260} />
          <div className="chart-caption">
            已完成 {project.phases.filter((phase) => phase.status === 'done').length} 个阶段，略过{' '}
            {project.phases.filter((phase) => phase.status === 'waived').length} 个阶段；阶段状态不因平台开发而改变。
          </div>
        </SectionCard>
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">研究模块入口</h2>
            <p className="mt-1 text-xs text-slate-400">八个研究模块独立成页，支持模块间跳转和来源追溯。</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {modules.map((module) => (
            <button
              key={module.id}
              type="button"
              onClick={() => navigate(MODULE_ROUTES[module.id])}
              className="card group flex flex-col px-5 py-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-light text-base font-bold text-accent-dark">
                  {module.letter}
                </span>
                <span className="text-lg text-muted/70 transition group-hover:text-accent-dark">
                  {MODULE_ICONS[module.id] ?? <ArrowRightOutlined />}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <h3 className="text-base font-semibold text-ink">{module.label}</h3>
                <ArrowRightOutlined className="text-xs text-muted transition group-hover:translate-x-0.5 group-hover:text-accent-dark" />
              </div>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{MODULE_COPY[module.id] ?? ''}</p>
              <div className="mt-3 border-t border-line pt-2.5 text-[11px] font-medium text-ink/70">{moduleCounts(module.id)}</div>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard title="证据等级体系" subtitle="所有页面使用同一套 A—G 含义，来源于 project.json.data_policy。" className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {gradeMeta.map((meta) => (
              <div key={meta.grade} className="flex gap-2.5 rounded-lg border border-line bg-surfaceAlt/40 p-2.5">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-bold text-white"
                  style={{ backgroundColor: GRADE_HEX[meta.grade] }}
                >
                  {meta.grade}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">
                    {meta.label}
                    <span className="ml-1.5 font-normal text-muted">（{sourceStats.byType[meta.grade]} 条）</span>
                  </div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{meta.note}</div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="研究提示与数据边界" subtitle="保留项目原有结论边界，不在平台中补造数据。">
          <div className="space-y-2.5">
            {project.phase6_waiver_note ? <Note tone="warn">{project.phase6_waiver_note}</Note> : null}
            {sources.human_review ? (
              <Note tone="info" title="项目组人工复查">
                {sources.human_review.completed_at} 由{sources.human_review.reviewer}复查：{sources.human_review.result}；人工已复核{' '}
                {sources.human_review.sources_human_checked} 条，现场核实 {sources.human_review.sources_field_checked} 条。人工复查不代表现场核实。
              </Note>
            ) : null}
            <Note tone="muted">{project.disclaimer}</Note>
            <div className="text-[11px] leading-relaxed text-muted">
              阶段7结论：10 项优势评分总体 {advantages.scoring.overall_score}/5，置信度{advantages.scoring.overall_confidence}；
              2019 设计产能、2026 环评规模与 2025 实际产销量口径不同，不可相互替代。
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="text-[11px] text-slate-500">
        {project.title} · {project.version} · 数据截止 {project.as_of} · 模块标签同步自 project.json（
        {gradeMeta.length} 个证据等级，{modules.length} 个研究模块）
      </div>
    </div>
  );
}
