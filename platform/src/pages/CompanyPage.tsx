import { useMemo } from 'react';
import { Collapse, Tag, Timeline } from 'antd';
import {
  BankOutlined,
  EnvironmentOutlined,
  ExperimentOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { BulletList } from '../components/BulletList';
import { VerificationDetails } from '../components/VerificationDetails';
import { useResearch } from '../services/dataContext';
import { useFocusParam } from '../hooks/useFocusParam';
import { sourceIdsFromText } from '../services/analysis';
import { employeeDonutOption, segmentBarOption } from '../charts/options';

const PERSON_LABELS: Record<string, string> = {
  legal_representative: '法定代表人',
  enterprise_head: '企业负责人',
  quality_head: '质量负责人',
  quality_authorized_person: '质量受权人',
  production_head: '生产负责人',
};

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surfaceAlt/50 px-3 py-2.5">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="mt-1 text-base font-semibold text-ink">{value}</div>
      {hint ? <div className="mt-0.5 text-[11px] leading-tight text-muted">{hint}</div> : null}
    </div>
  );
}

export default function CompanyPage() {
  useFocusParam('focus');
  const { data } = useResearch();
  const { company } = data;
  const identity = company.identity;
  const snapshot = company.snapshot_2025;
  const h1 = company.snapshot_2026_h1;
  const rd = company.rd;
  const manufacturing = company.manufacturing;

  const segmentOption = useMemo(
    () =>
      segmentBarOption(
        company.segments_2025.map((segment) => ({
          name: String(segment.name ?? ''),
          revenue_yi: Number(segment.revenue_yi ?? 0),
          yoy_pct: Number(segment.revenue_yoy_pct ?? 0),
        })),
      ),
    [company.segments_2025],
  );
  const employeeOption = useMemo(() => employeeDonutOption(company.employees), [company.employees]);

  const baseSourceIds = useMemo(
    () => [...new Set(company.bases.flatMap((base) => (base.evidence as string[] | undefined) ?? []))],
    [company.bases],
  );
  const manufacturingSourceIds = useMemo(
    () =>
      [
        ...new Set([
          ...sourceIdsFromText(JSON.stringify(manufacturing)),
          ...baseSourceIds,
        ]),
      ].slice(0, 16),
    [manufacturing, baseSourceIds],
  );
  const segmentSourceIds = useMemo(() => sourceIdsFromText(JSON.stringify(company.segments_2025)), [company.segments_2025]);
  const h1SourceIds = (h1.evidence as string[] | undefined) ?? [];
  const rdSourceIds = useMemo(() => sourceIdsFromText(JSON.stringify([rd, company.employees])), [rd, company.employees]);
  const competitionSourceIds = useMemo(
    () => sourceIdsFromText(JSON.stringify([company.industry_position, company.main_competitors_note, company.portfolio])),
    [company.industry_position, company.main_competitors_note, company.portfolio],
  );

  const verificationBlocks = [
    { key: 'stage2', label: '阶段2 · 企业及行业公开资料核对', data: company.stage2_verification },
    { key: 'stage4', label: '阶段4 · 工艺设备与产线线索核对', data: company.stage4_verification },
    { key: 'stage5', label: '阶段5 · GMP 与质量体系核对', data: company.stage5_verification },
    { key: 'stage6', label: '阶段6 · 公开资料复核与阶段6略过', data: company.stage6_verification },
  ];

  const stockHistory = (identity.stock_short_name_history as Array<Record<string, unknown>> | undefined) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 A · 企业概况"
        title="华润江中：企业概况"
        description={String(identity.positioning ?? '')}
        actions={<SourceChips ids={company.source_ids} max={6} label="本模块来源" />}
      />

      <SectionCard
        id="company-identity"
        title="企业身份"
        subtitle="企业名称、性质、行业、注册地与证券信息；名称变更与证券简称历史保留原文说明。"
        extra={<SourceChips ids={sourceIdsFromText(JSON.stringify(identity))} max={8} />}
      >
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['企业名称', identity.name],
            ['英文名称', identity.english_name],
            ['证券代码 / 简称', `${identity.stock_code ?? ''} · ${identity.stock_short_name ?? ''}`],
            ['曾用证券简称', identity.former_short_name],
            ['成立日期', identity.established],
            ['前身', identity.predecessor],
            ['法定代表人', identity.legal_representative],
            ['注册资本', identity.registered_capital],
            ['企业性质', identity.ownership],
            ['实际控制人', identity.actual_controller],
            ['控股股东', identity.controlling_shareholder],
            ['所属行业', identity.industry],
            ['注册地址', identity.headquarters],
            ['统一社会信用代码', identity.credit_code],
            ['官方网站', identity.website],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <div className="kpi-label">{String(label)}</div>
              <div className="mt-1 break-words text-sm leading-relaxed text-ink">{String(value ?? '未注明')}</div>
            </div>
          ))}
        </div>
        {identity.name_change_note ? <Note className="mt-4" tone="info" title="名称变更说明">{String(identity.name_change_note)}</Note> : null}
        {stockHistory.length > 0 ? (
          <div className="mt-4">
            <div className="mb-2 text-xs font-semibold text-ink">证券简称历史</div>
            <div className="flex flex-wrap gap-2">
              {stockHistory.map((item, index) => (
                <Tag key={index} className="!m-0 !whitespace-normal !text-xs">
                  {String(item.date ?? '')} · {String(item.short_name ?? '')}
                  {item.note ? `（${String(item.note)}）` : ''}
                </Tag>
              ))}
            </div>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        id="company-financials"
        title="经营与财务快照"
        subtitle="2025 年年度报告与 2026 年半年度报告；半年度数据未经审计。金额单位：亿元。"
        extra={<SourceChips ids={[...new Set([...h1SourceIds, ...segmentSourceIds])]} max={8} />}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <KpiCard label="2025 营业收入" value={`${snapshot.revenue_yi} 亿`} hint={`同比 ${snapshot.revenue_yoy_pct}%`} tone="accent" />
          <KpiCard label="2025 归母净利润" value={`${snapshot.net_profit_yi} 亿`} hint={`同比 ${snapshot.net_profit_yoy_pct}%`} />
          <KpiCard label="2025 整体毛利率" value={`${snapshot.gross_margin_pct}%`} hint="企业定期报告口径" />
          <KpiCard label="2025 经营现金流" value={`${snapshot.operating_cash_flow_yi} 亿`} hint="经营活动产生的现金流量净额" />
          <KpiCard label="2025 总资产" value={`${snapshot.total_assets_yi} 亿`} hint="年末数" />
          <KpiCard label="2025 员工总数" value={`${snapshot.employees} 人`} hint={`研发人员 ${snapshot.rd_personnel} 人`} />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">2025 年分板块收入</div>
            <EChart option={segmentOption} height={280} />
            <div className="chart-caption">
              单位：亿元；柱顶同时标注同比。来源见本卡右上角来源标识（A 类企业官方公开数据）。2025 年 OTC 收入占比约{' '}
              {Math.round((Number(company.segments_2025[0]?.revenue_yi ?? 0) / Number(snapshot.revenue_yi ?? 1)) * 100)}%。
            </div>
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-ink">2026 年半年度快照</div>
              <SourceChips ids={h1SourceIds} max={6} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Stat label="营业收入" value={`${h1.revenue_yi} 亿元`} hint={`同比 ${h1.revenue_yoy_pct}%`} />
              <Stat label="归母净利润" value={`${h1.net_profit_yi} 亿元`} hint={`同比 ${h1.net_profit_yoy_pct}%`} />
              <Stat label="OTC（非处方药）收入" value={`${h1.otc_revenue_yi} 亿元`} hint={`同比 ${h1.otc_yoy_pct}%`} />
              <Stat label="处方药收入" value={`${h1.rx_revenue_yi} 亿元`} hint={`同比 ${h1.rx_yoy_pct}%`} />
              <Stat label="健康消费品收入" value={`${h1.consumer_revenue_yi} 亿元`} hint={`同比 ${h1.consumer_yoy_pct}%`} />
              <Stat label="报告期" value={String(h1.period ?? '')} hint="未经审计" />
            </div>
            <Note className="mt-3" tone="muted">{String(h1.note ?? '')}</Note>
            <div className="mt-3 space-y-1.5 text-xs">
              {company.segments_2026_h1.map((segment) => (
                <div key={String(segment.name)} className="flex items-start justify-between gap-3 rounded bg-surfaceAlt/60 px-2.5 py-1.5">
                  <span className="font-medium text-ink">{String(segment.name)}</span>
                  <span className="text-right text-muted">
                    {String(segment.revenue_yi)} 亿元 · 同比 {String(segment.revenue_yoy_pct)}%
                    {segment.note ? <span className="block text-[11px]">{String(segment.note)}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        {snapshot.share_note ? <Note className="mt-4" tone="muted">{String(snapshot.share_note)}</Note> : null}
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SectionCard
          id="company-rd"
          title="人力资源与研发"
          subtitle="员工结构与研发投入；研发人员占比为企业披露口径。"
          extra={<SourceChips ids={rdSourceIds} max={6} />}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="研发投入" value={`${rd.investment_yi} 亿元`} />
            <Stat label="研发强度" value={`${rd.intensity_pct}%`} />
            <Stat label="研发人员" value={`${rd.personnel} 人`} hint={`占比 ${rd.personnel_ratio_pct}%`} />
            <Stat label="有效专利" value={`${rd.valid_patents} 件`} hint={`2025 申请 ${rd.patent_applications_2025} / 授权 ${rd.patent_grants_2025}`} />
          </div>
          <EChart option={employeeOption} height={260} />
          <div className="chart-caption">员工结构：生产 {company.employees.production} 人、销售 {company.employees.sales} 人、技术 {company.employees.technical} 人、财务 {company.employees.finance} 人、行政 {company.employees.admin} 人。</div>
          <Note className="mt-3" tone="muted">{String(company.employees.note ?? '')}</Note>
          <div className="mt-3">
            <div className="mb-1.5 text-xs font-semibold text-ink">研发平台</div>
            <BulletList items={((rd.platforms as string[] | undefined) ?? []).map((item) => item)} />
          </div>
          <Note className="mt-3" tone="muted">{String(rd.notes ?? '')}</Note>
        </SectionCard>

        <SectionCard
          id="company-manufacturing"
          title="生产基地与制造能力"
          subtitle="公开披露的基地、自动化与产能口径；设计产能、环评规模与实际产量不可互相替代。"
          extra={<SourceChips ids={manufacturingSourceIds} max={8} />}
        >
          <div className="grid grid-cols-2 gap-3">
            <Stat label="主要基地" value={String(manufacturing.main_base ?? '')} hint={`${String(manufacturing.main_base_area ?? '')} · ${String(manufacturing.main_base_built ?? '')}`} />
            <Stat label="自动化水平" value={String(manufacturing.automation_rate ?? '')} />
            <Stat label="产能变化" value={String(manufacturing.capacity_change ?? '')} hint="企业自述，无绝对产能口径" />
            <Stat label="2026 环评项目投资" value={`${manufacturing.capacity_project_2026?.investment_yi ?? '未注明'} 亿元`} hint={String(manufacturing.capacity_project_2026?.name ?? '')} />
          </div>
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-ink">生产基地</div>
            <div className="space-y-2.5">
              {company.bases.map((base) => (
                <div key={String(base.name)} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-ink">
                      <EnvironmentOutlined className="mr-1.5 text-accent-dark" />
                      {String(base.name)}
                    </div>
                    <SourceChips ids={(base.evidence as string[] | undefined) ?? []} max={6} />
                  </div>
                  <div className="mt-1 text-xs text-muted">{String(base.location ?? '')}</div>
                  <div className="mt-1.5 text-xs leading-relaxed text-ink/85">{String(base.role ?? '')}</div>
                  {base.note ? <div className="mt-1 text-[11px] leading-relaxed text-muted">{String(base.note)}</div> : null}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-ink">产能口径记录</div>
            <div className="space-y-2">
              {(manufacturing.capacity_notes as Array<Record<string, unknown>> | undefined)?.map((item, index) => (
                <div key={index} className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs leading-relaxed text-amber-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{String(item.period ?? '')} 年口径</strong>
                    <SourceChips ids={(item.evidence as string[] | undefined) ?? []} max={6} />
                  </div>
                  <div className="mt-1">{String(item.statement ?? '')}</div>
                </div>
              ))}
            </div>
          </div>
          <Note className="mt-3" tone="warn">{String(manufacturing.capacity_consistency_note ?? '')}</Note>
          <div className="mt-3 text-xs leading-relaxed text-ink/85">
            <strong>在建/拟建项目：</strong>
            {String(manufacturing.capacity_project_2026?.name ?? '')}；{String(manufacturing.capacity_project_2026?.status_note ?? '')}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Tag color="geekblue" className="!m-0 !h-auto !whitespace-normal leading-relaxed">数字化：{((manufacturing.digital_systems as string[] | undefined) ?? []).join(' / ')}</Tag>
            <Tag color="green" className="!m-0 !h-auto !whitespace-normal leading-relaxed">质量体系：{((manufacturing.quality_systems as string[] | undefined) ?? []).join(' / ')}</Tag>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        id="company-timeline"
        title="发展沿革"
        subtitle="关键时间节点；原文保留，不将历史证书或历史快照当作现行状态。"
        extra={<HistoryOutlined className="text-accent-dark" />}
      >
        <Timeline
          items={company.timeline.map((item) => ({
            color: '#0f8f8f',
            children: (
              <div>
                <div className="text-sm font-semibold text-ink">{String(item.year)} 年</div>
                <div className="mt-0.5 text-xs leading-relaxed text-ink/80">{String(item.event)}</div>
              </div>
            ),
          }))}
        />
      </SectionCard>

      <SectionCard
        id="company-licenses"
        title="药品生产资质"
        subtitle="现行许可证与历史 GMP 证书分开呈现；许可证范围不等于各产线均已通过 GMP 符合性检查。"
        extra={<SafetyCertificateOutlined className="text-accent-dark" />}
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {company.licenses.map((license, index) => {
            const personnel = license.key_personnel as Record<string, unknown> | undefined;
            return (
              <div key={index} className="rounded-lg border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <BankOutlined className="text-accent-dark" />
                      {String(license.label ?? '许可证')}
                    </div>
                    <div className="mt-1 font-mono text-xs text-muted">{String(license.number ?? '')}</div>
                  </div>
                  <SourceChips ids={(license.evidence as string[] | undefined) ?? []} max={8} />
                </div>
                <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink/85">
                  {license.authority ? <div><span className="font-semibold text-muted">发证机关：</span>{String(license.authority)}</div> : null}
                  {license.current_valid_until || license.valid_until ? (
                    <div>
                      <span className="font-semibold text-muted">有效期至：</span>
                      {String(license.current_valid_until ?? license.valid_until)}
                      {license.current_issue_date ? `（发证日期 ${String(license.current_issue_date)}）` : ''}
                      {license.public_snapshot_expiry ? `；公开页面快照日期 ${String(license.public_snapshot_expiry)}` : ''}
                    </div>
                  ) : null}
                  <div><span className="font-semibold text-muted">生产范围：</span>{String(license.scope ?? '')}</div>
                </div>
                {personnel ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Object.entries(personnel).map(([key, value]) => (
                      <Tag key={key} className="!m-0">
                        {PERSON_LABELS[key] ?? key}：{String(value)}
                      </Tag>
                    ))}
                  </div>
                ) : null}
                {license.status_note ? <Note className="mt-3" tone="info">{String(license.status_note)}</Note> : null}
                {Array.isArray(license.change_notes) ? (
                  <div className="mt-3">
                    <div className="mb-1 text-xs font-semibold text-ink">变更与限制记录</div>
                    <BulletList items={(license.change_notes as string[]).map((item) => item)} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        id="company-competition"
        title="业务组合与行业地位"
        subtitle="企业公开披露、榜单与企业自述；榜单口径和统计年度限制请以原文为准。"
        extra={<SourceChips ids={competitionSourceIds} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="space-y-3">
            <div className="text-sm font-semibold text-ink">业务组合</div>
            {company.portfolio.map((segment) => (
              <div key={String(segment.segment)} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-xs font-semibold text-ink">{String(segment.segment)}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {((segment.products as string[] | undefined) ?? []).map((productName) => (
                    <Tag key={productName} className="!m-0">{productName}</Tag>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 text-xs leading-relaxed text-ink/85">
            <div className="text-sm font-semibold text-ink">行业地位（原文）</div>
            {[
              ['品牌', company.industry_position.brand],
              ['产品排名', company.industry_position.product_rank],
              ['渠道', company.industry_position.channel],
              ['荣誉与认定', company.industry_position.recognition],
              ['OTC 经营', company.industry_position.otc_2025],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-surfaceAlt/50 p-2.5">
                <span className="font-semibold text-muted">{String(label)}：</span>
                {String(value ?? '')}
              </div>
            ))}
            {company.industry_position.ranking_note ? <Note tone="warn">{String(company.industry_position.ranking_note)}</Note> : null}
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-semibold text-ink">主要竞争对手（研究记录）</div>
          <div className="flex flex-wrap gap-1.5">
            {company.main_competitors.map((name) => (
              <Tag key={name} className="!m-0">{name}</Tag>
            ))}
          </div>
          {company.main_competitors_note ? <Note className="mt-2" tone="muted">{company.main_competitors_note}</Note> : null}
        </div>
      </SectionCard>

      <SectionCard
        id="company-verification"
        title="企业模块核对记录"
        subtitle="阶段2—6的核对问题、发现、状态与证据；阶段6未开展现场核实，公开复核不等于现场结论。"
        extra={<ExperimentOutlined className="text-accent-dark" />}
      >
        <Collapse
          size="small"
          defaultActiveKey={['stage2']}
          items={verificationBlocks.map((block) => ({
            key: block.key,
            label: <span className="text-sm font-medium">{block.label}</span>,
            children: <VerificationDetails data={block.data} />,
          }))}
        />
      </SectionCard>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <TeamOutlined />
        企业模块全部来源（{company.source_ids.length} 条）
        <SourceChips ids={company.source_ids} max={8} />
      </div>
    </div>
  );
}
