import { useMemo } from 'react';
import { Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { DataNatureBadge } from '../components/DataNatureBadge';
import { BulletList } from '../components/BulletList';
import { useResearch } from '../services/dataContext';
import { useFocusParam } from '../hooks/useFocusParam';
import { sourceIdsFromText } from '../services/analysis';
import {
  capacityBarOption,
  financialTrendOption,
  peerScatterOption,
  productOutputOption,
  rdInvestmentOption,
  segmentBarOption,
} from '../charts/options';
import type { JsonObject, MarketProductRow } from '../types/data';

const COMPETITIVE_LABELS: Record<string, string> = {
  brand: '品牌',
  channel: '渠道',
  cost: '成本',
  product_concentration: '产品集中度',
  raw_material: '原材料',
  competition: '竞争格局',
  quality_and_compliance: '质量与合规',
  international: '国际化',
  otc_2025_2026h1: 'OTC 经营',
};

export default function ProductionDataPage() {
  useFocusParam('focus');
  const { data } = useResearch();
  const { market, company } = data;
  const industry = market.industry_context;
  const pharma = industry.pharma_manufacturing_2025 as JsonObject;
  const otcMarket = industry.otc_market_2025 as JsonObject;
  const position = market.market_position;
  const h1 = market.financial_trend_h1_2026;
  const procurement = market.procurement_2026;
  const capacity = market.capacity_2026_eia;
  const rd = market.rd;

  const financialOption = useMemo(() => financialTrendOption(market.financial_trend), [market.financial_trend]);
  const segmentOption = useMemo(() => segmentBarOption(market.segment_2025), [market.segment_2025]);
  const outputOption = useMemo(() => productOutputOption(market.products_2025), [market.products_2025]);
  const peerOption = useMemo(() => peerScatterOption(market.peer_comparison.rows), [market.peer_comparison.rows]);
  const capacityOption = useMemo(() => capacityBarOption(capacity), [capacity]);
  const rdOption = useMemo(() => rdInvestmentOption(rd), [rd]);

  const productColumns: ColumnsType<MarketProductRow> = [
    { title: '产品', dataIndex: 'name', key: 'name' },
    { title: '单位', dataIndex: 'unit', key: 'unit', width: 70 },
    { title: '生产量', dataIndex: 'production', key: 'production', width: 90 },
    { title: '生产同比', dataIndex: 'production_yoy', key: 'production_yoy', width: 90, render: (value: number) => `${value}%` },
    { title: '销售量', dataIndex: 'sales', key: 'sales', width: 90 },
    { title: '销售同比', dataIndex: 'sales_yoy', key: 'sales_yoy', width: 90, render: (value: number) => `${value}%` },
    { title: '库存量', dataIndex: 'inventory', key: 'inventory', width: 90 },
    { title: '库存同比', dataIndex: 'inventory_yoy', key: 'inventory_yoy', width: 90, render: (value: number) => `${value}%` },
  ];

  const winnerColumns: ColumnsType<JsonObject> = [
    { title: '序号', key: 'index', width: 60, render: (_: unknown, __: JsonObject, index: number) => index + 1 },
    { title: '中选企业', dataIndex: 'company', key: 'company' },
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 120 },
    { title: '包装', dataIndex: 'pack', key: 'pack', width: 140 },
  ];

  const capacityScale = (capacity.existing_product_scale as Record<string, string> | undefined) ?? {};
  const capacityRows = Object.entries(capacityScale).map(([product, scale]) => ({ product, scale }));

  const eiaFields = Object.keys(capacityScale);
  const rd2024 = rd['2024'] as JsonObject | undefined;
  const rd2025 = rd['2025'] as JsonObject | undefined;
  const patents = rd.patents_2025 as JsonObject | undefined;

  const shareCards = [
    { label: '胃肠道疾病用药中成药 OTC 品牌份额（2023）', item: position.share_gi_otc_2023 },
    { label: '健胃消食片品类内 OTC 份额（2021—2024，二次转引）', item: position.share_within_jianwei_otc },
    { label: '消化系统疾病中成药品牌份额（2025H1，大盘口径）', item: position.share_otc_digestive_2025h1 },
    { label: '媒体报道健胃消食片市占率（2025，媒体口径）', item: position.share_jianwei_2025_media },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 F · 生产数据"
        title="生产数据与经营指标"
        description="企业实际产销存量、财务趋势、行业参考与产能口径分开呈现；OTC（非处方药）与非处方药行业数据、不同单位、年份与分母的市场数据不合并。"
        actions={<SourceChips ids={market.source_ids} max={6} label="本模块来源" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="2025 营业收入" value={`${company.snapshot_2025.revenue_yi} 亿元`} hint={`同比 ${company.snapshot_2025.revenue_yoy_pct}%`} tone="accent" />
        <KpiCard label="2025 归母净利润" value={`${company.snapshot_2025.net_profit_yi} 亿元`} hint={`同比 ${company.snapshot_2025.net_profit_yoy_pct}%`} />
        <KpiCard label="2025 整体毛利率" value={`${company.snapshot_2025.gross_margin_pct}%`} hint="企业定期报告口径" />
        <KpiCard label="健胃消食片生产" value={`${market.product_production_2025.jianwei?.production ?? 0} 万盒`} hint={`同比 ${market.products_2025[0]?.production_yoy ?? ''}%`} tone="accent" />
        <KpiCard label="健胃消食片销售" value={`${market.product_production_2025.jianwei?.sales ?? 0} 万盒`} hint={`同比 ${market.products_2025[0]?.sales_yoy ?? ''}%`} />
        <KpiCard label="2026 H1 营业收入" value={`${h1.revenue_yi} 亿元`} hint={`未经审计 · 同比 ${h1.revenue_yoy_pct}%`} />
      </div>

      <SectionCard
        id="data-financial"
        title="财务趋势与业务板块"
        subtitle="2023—2025 年营收与归母净利润；2026 年半年度补充数据未经审计。数据来自上市公司定期报告。"
        extra={<SourceChips ids={sourceIdsFromText(JSON.stringify([market.financial_trend_h1_2026, company.snapshot_2026_h1, company.industry_position, market.industry_context.otc_dynamics]))} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">营业收入与归母净利润（亿元）</div>
            <EChart option={financialOption} height={300} />
            <div className="chart-caption">
              2023 年为同一控制下企业合并追溯调整后数据；2025 年营收 {market.financial_trend[2]?.revenue} 亿元、归母净利润{' '}
              {market.financial_trend[2]?.net_profit} 亿元。来源：A-01 年度报告口径。
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">2025 年分板块收入（亿元）</div>
            <EChart option={segmentOption} height={300} />
            <div className="chart-caption">非处方药、处方药、健康消费品及其他；柱顶标注收入与同比。</div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
            <div className="text-[11px] text-muted">2026 H1 营业收入</div>
            <div className="mt-1 text-base font-semibold text-ink">{h1.revenue_yi} 亿元</div>
            <div className="text-[11px] text-muted">同比 {h1.revenue_yoy_pct}%</div>
          </div>
          <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
            <div className="text-[11px] text-muted">2026 H1 归母净利润</div>
            <div className="mt-1 text-base font-semibold text-ink">{h1.net_profit_yi} 亿元</div>
            <div className="text-[11px] text-muted">同比 {h1.net_profit_yoy_pct}%</div>
          </div>
          <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
            <div className="text-[11px] text-muted">2026 H1 OTC（非处方药）收入</div>
            <div className="mt-1 text-base font-semibold text-ink">{company.snapshot_2026_h1.otc_revenue_yi} 亿元</div>
            <div className="text-[11px] text-muted">同比 {company.snapshot_2026_h1.otc_yoy_pct}%</div>
          </div>
          <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
            <div className="text-[11px] text-muted">2026 H1 处方药收入</div>
            <div className="mt-1 text-base font-semibold text-ink">{company.snapshot_2026_h1.rx_revenue_yi} 亿元</div>
            <div className="text-[11px] text-muted">同比 {company.snapshot_2026_h1.rx_yoy_pct}%</div>
          </div>
        </div>
        <Note className="mt-3" tone="muted">{String(h1.note ?? '')}</Note>
      </SectionCard>

      <SectionCard
        id="data-production"
        title="主要产品产销量（2025 年）"
        subtitle="单位：万盒。健胃消食片按产品名称披露，未按批准文号/规格拆分；不能换算为片数或用于产能利用率。"
        extra={<SourceChips ids={[...new Set([...(data.product.market.source_ids ?? []), ...sourceIdsFromText(JSON.stringify(market.products_2025))])]} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">主要产品生产、销售与库存（万盒）</div>
            <EChart option={outputOption} height={360} />
            <div className="chart-caption">来源：A-01 年度报告产销量表；单位“万盒”为包装单位，不是“万片”。</div>
          </div>
          <div className="space-y-3">
            <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-ink">健胃消食片 2025 年产销存</div>
                <DataNatureBadge label="企业公开数据" />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[11px] text-muted">生产</div>
                  <div className="mt-1 font-mono text-base font-semibold text-ink">{market.product_production_2025.jianwei?.production ?? 0}</div>
                  <div className="text-[10px] text-muted">万盒</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">销售</div>
                  <div className="mt-1 font-mono text-base font-semibold text-ink">{market.product_production_2025.jianwei?.sales ?? 0}</div>
                  <div className="text-[10px] text-muted">万盒</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">库存</div>
                  <div className="mt-1 font-mono text-base font-semibold text-ink">{market.product_production_2025.jianwei?.inventory ?? 0}</div>
                  <div className="text-[10px] text-muted">万盒</div>
                </div>
              </div>
            </div>
            <Note tone="warn">{String(market.product_production_2025.note ?? '')}</Note>
            <Note tone="muted">{String(data.product.market.note ?? '')}</Note>
            <Note tone="muted">包装结构公开情况：{market.product_production_2025.packaging_structure_disclosed ? '已公开' : '未按规格/包装拆分披露'}。</Note>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <Table<MarketProductRow>
            rowKey={(record) => record.name}
            columns={productColumns}
            dataSource={market.products_2025}
            pagination={false}
            size="small"
            scroll={{ x: 900 }}
          />
        </div>
      </SectionCard>

      <SectionCard
        id="data-industry"
        title="行业规模与市场竞争口径"
        subtitle="行业参考数据（E 类）不得当作企业实际数据；不同市场份额的分母不同，禁止合并比较。"
        extra={<DataNatureBadge label="行业参考 / 混合来源" />}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-orange-200 bg-orange-50/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-muted">2025 医药制造业营业收入</div>
              <SourceChips ids={[String(pharma.source ?? '')]} max={2} />
            </div>
            <div className="mt-1 text-xl font-semibold text-ink">{pharma.revenue_yi} 亿元</div>
            <div className="mt-0.5 text-[11px] text-muted">同比 {pharma.revenue_yoy_pct}% · 规模以上工业企业口径</div>
          </div>
          <div className="rounded-lg border border-orange-200 bg-orange-50/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-muted">2025 医药制造业利润</div>
              <DataNatureBadge label="行业参考" />
            </div>
            <div className="mt-1 text-xl font-semibold text-ink">{pharma.profit_yi} 亿元</div>
            <div className="mt-0.5 text-[11px] text-muted">同比 {pharma.profit_yoy_pct}% · 成本 {pharma.cost_yi} 亿元</div>
          </div>
          <div className="rounded-lg border border-orange-200 bg-orange-50/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-muted">2025 中国 OTC 市场规模</div>
              <SourceChips ids={[String(otcMarket.source ?? '')]} max={2} />
            </div>
            <div className="mt-1 text-xl font-semibold text-ink">{otcMarket.size_yi} 亿元</div>
            <div className="mt-0.5 text-[11px] text-muted">整体增长：{String(otcMarket.growth ?? '')}；消化类增长 {otcMarket.digestive_growth_pct}%</div>
          </div>
          <div className="rounded-lg border border-orange-200 bg-orange-50/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] text-muted">2025 OTC 新品与药店</div>
              <DataNatureBadge label="行业参考" />
            </div>
            <div className="mt-1 text-base font-semibold text-ink">新品 {otcMarket.new_otc_products} 个</div>
            <div className="mt-0.5 text-[11px] text-muted">同比 {otcMarket.new_otc_products_yoy_pct}%；药店净减少 {otcMarket.pharmacy_net_closures} 家；连锁率 {otcMarket.chain_rate_pct}%</div>
          </div>
        </div>
        <Note className="mt-2" tone="muted">{String(pharma.note ?? '')} {String(otcMarket.note ?? '')}</Note>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">市场份额：不同口径分开看（不合并）</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {shareCards.map(({ label, item }) => (
              <div key={label} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-[11px] font-medium leading-relaxed text-muted">{label}</div>
                <div className="mt-1 text-xl font-semibold text-accent-dark">{String(item?.value ?? '')}</div>
                <div className="mt-1 text-[11px] leading-relaxed text-muted">{String(item?.scope ?? '')}</div>
                <div className="mt-1.5 text-[11px] leading-relaxed text-amber-800">{String(item?.note ?? '')}</div>
                <div className="mt-1.5">
                  <SourceChips ids={item?.source ? [String(item.source)] : []} max={2} />
                </div>
              </div>
            ))}
          </div>
          <Note className="mt-2" tone="warn">{String(position.caveat ?? '')}</Note>
          <div className="mt-3 grid grid-cols-1 gap-2 text-xs leading-relaxed text-ink/80 md:grid-cols-2">
            <div className="rounded-lg bg-surfaceAlt/50 p-3">
              <span className="font-semibold text-muted">排名口径：</span>
              {String(position.rank_claim ?? '')}
              <div className="mt-1 text-[11px] text-muted">{String(position.otc_ranking_2025?.note ?? '')}</div>
            </div>
            <div className="rounded-lg bg-surfaceAlt/50 p-3">
              <span className="font-semibold text-muted">批准文号线索：</span>
              {String(position.approvals ?? '')}
              <div className="mt-1 text-[11px] text-muted">{String(position.approvals_2026?.note ?? '')}</div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">同行营收与整体毛利率比较</div>
            <EChart option={peerOption} height={330} />
            <Note className="mt-2" tone="warn">{market.peer_comparison.basis}</Note>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">2026 年第四批全国中成药集采（健胃消食片）</div>
            <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3 text-xs leading-relaxed">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink">中选企业数：{procurement.jianwei?.awarded_count ?? 0} 家</span>
                <Tag color={procurement.jianwei?.jiangzhong_selected ? 'green' : 'orange'}>
                  江中药业{procurement.jianwei?.jiangzhong_selected ? '中选' : '未中选'}
                </Tag>
              </div>
              <div className="mt-1 text-muted">{String(procurement.jianwei?.note ?? '')}</div>
              <div className="mt-1 text-muted">结果日期：{String(procurement.result_date ?? '')} · {String(procurement.round ?? '')}</div>
              <div className="mt-1">
                <SourceChips ids={[String(procurement.source ?? ''), String(procurement.company_response?.source ?? '')].filter(Boolean)} max={4} />
              </div>
              <div className="mt-2 text-ink/80">
                公司回应（{String(procurement.company_response?.date ?? '')}）：{String(procurement.company_response?.statement ?? '')}
              </div>
            </div>
            <div className="mt-3 overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => `${String(record.company)}-${String(record.spec)}`}
                columns={winnerColumns}
                dataSource={(procurement.winners as JsonObject[]) ?? []}
                pagination={{ pageSize: 6, showSizeChanger: false, showTotal: (total) => `共 ${total} 家中选企业` }}
                size="small"
                scroll={{ x: 700 }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">经营与竞争分析（原文摘要）</div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(market.competitive_analysis).map(([key, value]) => (
              <div key={key} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
                <div className="text-[11px] font-semibold text-accent-dark">{COMPETITIVE_LABELS[key] ?? key}</div>
                <div className="mt-1 text-xs leading-relaxed text-ink/80">{String(value ?? '')}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            SWOT 分析（优势、劣势、机会、威胁）
            <DataNatureBadge label="先行脚手架 · 未按阶段7验收" />
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['优势', market.swot.strengths],
              ['劣势', market.swot.weaknesses],
              ['机会', market.swot.opportunities],
              ['威胁', market.swot.threats],
            ].map(([label, list]) => (
              <div key={String(label)} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-xs font-semibold text-ink">{String(label)}</div>
                <BulletList items={((list as string[] | undefined) ?? []).map((item) => item)} />
              </div>
            ))}
          </div>
          <Note className="mt-2" tone="warn">{market.swot_note}</Note>
        </div>
      </SectionCard>

      <SectionCard
        id="data-capacity"
        title="产能与设计规模口径"
        subtitle="设计产能（2019，历史）、环评现有工程产品规模（2026）与实际产销量（2025）不可相互替代。"
        extra={<SourceChips ids={[...new Set([String(capacity.source ?? ''), ...(data.product.market.source_ids ?? [])])]} max={8} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              2026 年环评现有工程产品规模
              <DataNatureBadge label="企业提供 / 政府公示 · 设计口径" />
            </div>
            <EChart option={capacityOption} height={280} />
            <div className="chart-caption">
              单位：亿片/年；数据来自 {String(capacity.source ?? '')} 环评报告表“现有工程产品规模”。合计{' '}
              {String(capacityScale.合计 ?? '')}。
            </div>
            <Note className="mt-2" tone="warn">{String(capacity.note ?? '')}</Note>
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              2019 年设计产能（历史证书，已到期）
              <DataNatureBadge label="历史设计产能" />
            </div>
            <div className="overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => `${String(record.line)}-${String(record.product)}`}
                columns={[
                  { title: '生产线', dataIndex: 'line', key: 'line' },
                  { title: '产品', dataIndex: 'product', key: 'product' },
                  { title: '设计产能', dataIndex: 'capacity', key: 'capacity' },
                  { title: '来源', dataIndex: 'source', key: 'source', width: 80, render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} /> },
                ]}
                dataSource={(data.equipment.capacity_2019.rows as unknown as JsonObject[]) ?? []}
                pagination={false}
                size="small"
              />
            </div>
            <Note className="mt-2" tone="warn">{data.equipment.capacity_2019.calculation_warning}</Note>
            <div className="mt-2 text-[11px] text-muted">
              2025 年实际生产量 {market.product_production_2025.jianwei?.production ?? 0} 万盒；不可乘以包装片数后除以设计产能计算利用率。
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
          {capacityRows.map((row) => (
            <div key={row.product} className="flex items-center justify-between rounded-lg bg-surfaceAlt/50 px-3 py-2 text-xs">
              <span className="font-medium text-ink">{row.product}</span>
              <span className="font-mono text-muted">{row.scale}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 text-[11px] text-muted">环评现有工程条目：{eiaFields.join('、')}。</div>
      </SectionCard>

      <SectionCard
        id="data-rd"
        title="研发投入、人员与专利"
        subtitle="2024—2025 年研发投入与强度；研发人员与专利指标来自年度报告/ESG。"
        extra={<SourceChips ids={sourceIdsFromText(JSON.stringify(rd))} max={6} />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">研发投入（亿元）与研发强度（%）</div>
            <EChart option={rdOption} height={280} />
            <div className="chart-caption">两点为 2024 年与 2025 年对比，不延伸为长期趋势；研发投入含资本化部分。</div>
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-[11px] text-muted">2024 年研发投入</div>
                <div className="mt-1 text-base font-semibold text-ink">{rd2024?.investment_yi} 亿元</div>
                <div className="text-[11px] text-muted">强度 {rd2024?.intensity_pct}%</div>
              </div>
              <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-[11px] text-muted">2025 年研发投入</div>
                <div className="mt-1 text-base font-semibold text-ink">{rd2025?.investment_yi} 亿元</div>
                <div className="text-[11px] text-muted">强度 {rd2025?.intensity_pct}%</div>
              </div>
              <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-[11px] text-muted">研发人员</div>
                <div className="mt-1 text-base font-semibold text-ink">{rd.rd_personnel} 人</div>
                <div className="text-[11px] text-muted">占比 {rd.rd_personnel_ratio_pct}%</div>
              </div>
              <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-[11px] text-muted">有效专利</div>
                <div className="mt-1 text-base font-semibold text-ink">{patents?.valid} 件</div>
                <div className="text-[11px] text-muted">2025 申请 {patents?.applications} / 授权 {patents?.grants}</div>
              </div>
            </div>
            <Note tone="muted">研发数据为企业公开披露；专利数量不等于技术优势，研发产出与商业回报之间仍需其他证据。</Note>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
