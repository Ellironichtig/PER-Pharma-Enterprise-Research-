import type { EChartsOption } from 'echarts';
import type {
  AdvantageItem,
  EvidenceGrade,
  MarketProductRow,
  ModuleMeta,
  Phase,
} from '../types/data';
import type { SourceStats } from '../services/sourceStats';
import type { GradeMeta } from '../services/grades';
import {
  axisStyle,
  baseChart,
  CHART,
  GRADE_HEX,
  legendStyle,
  PHASE_STATUS_LABEL,
  qualityStatusColor,
  statusHex,
  FONT_FAMILY,
} from './theme';

export function gradeDonutOption(meta: GradeMeta[], stats: SourceStats): EChartsOption {
  const data = meta.map((item) => ({
    name: `${item.grade} ${item.label}`,
    value: stats.byType[item.grade],
    itemStyle: { color: GRADE_HEX[item.grade] },
  }));
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'item',
      formatter: '{b}<br/>{c} 条来源（{d}%）',
    },
    legend: {
      ...legendStyle(),
      bottom: 0,
      left: 'center',
      type: 'scroll',
      pageIconColor: CHART.accent,
      pageTextStyle: { color: CHART.muted },
    },
    title: {
      text: String(stats.total),
      subtext: '来源总数',
      left: 'center',
      top: '31%',
      textAlign: 'center',
      textStyle: { fontSize: 28, fontWeight: 600, color: CHART.ink, fontFamily: FONT_FAMILY },
      subtextStyle: { fontSize: 11, color: CHART.muted, fontFamily: FONT_FAMILY },
    },
    series: [
      {
        type: 'pie',
        radius: ['48%', '68%'],
        center: ['50%', '42%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: '#ffffff', borderWidth: 2, borderRadius: 3 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 12, fontWeight: 600, formatter: '{b}\n{c} 条' } },
        data,
      },
    ],
  };
}

export function verificationBarOption(stats: SourceStats): EChartsOption {
  return {
    ...baseChart(),
    tooltip: { ...(baseChart().tooltip as object), trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { ...legendStyle(), top: 0, left: 0, data: ['已完成', '未完成'] },
    grid: { left: 12, right: 24, top: 34, bottom: 6, containLabel: true },
    xAxis: { type: 'value', ...axisStyle(), max: stats.total },
    yAxis: {
      type: 'category',
      data: ['文件/页面级核对', '人工复核', '现场核实'],
      ...axisStyle(),
      axisLabel: { color: CHART.muted, fontSize: 11 },
    },
    series: [
      {
        name: '已完成',
        type: 'bar',
        stack: 'total',
        barWidth: 16,
        itemStyle: { color: CHART.accent },
        label: { show: true, position: 'inside', color: '#ffffff', fontSize: 11 },
        data: [stats.deskChecked, stats.humanChecked, stats.fieldChecked],
      },
      {
        name: '未完成',
        type: 'bar',
        stack: 'total',
        barWidth: 16,
        itemStyle: { color: '#e2e8f0' },
        label: { show: true, position: 'inside', color: CHART.muted, fontSize: 11 },
        data: [stats.deskUnchecked, stats.humanUnchecked, stats.fieldUnchecked],
      },
    ],
  };
}

export function moduleCitationOption(modules: ModuleMeta[], counts: Map<string, number>): EChartsOption {
  const data = [...modules].reverse().map((module) => ({
    name: `${module.letter} ${module.label}`,
    value: counts.get(module.id) ?? 0,
  }));
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as Array<{ name: string; value: number }>;
        const item = list[0];
        return `${item.name}<br/>引用来源 ${item.value} 条（含正文提及）`;
      },
    },
    grid: { left: 12, right: 36, top: 12, bottom: 8, containLabel: true },
    xAxis: { type: 'value', ...axisStyle(), axisLabel: { show: false }, splitLine: { show: false } },
    yAxis: { type: 'category', data: data.map((item) => item.name), ...axisStyle() },
    series: [
      {
        type: 'bar',
        data: data.map((item) => item.value),
        barWidth: 14,
        itemStyle: { color: CHART.accent, borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', color: CHART.ink, fontSize: 11 },
      },
    ],
  };
}

export function phaseStatusOption(phases: Phase[]): EChartsOption {
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { dataIndex: number };
        const phase = phases[p.dataIndex];
        return `第 ${phase.num} 阶段：${phase.name}<br/>状态：${PHASE_STATUS_LABEL[phase.status] ?? phase.status}<br/>${phase.summary}`;
      },
    },
    grid: { left: 12, right: 74, top: 10, bottom: 6, containLabel: true },
    xAxis: { type: 'value', max: 1, show: false },
    yAxis: {
      type: 'category',
      inverse: true,
      data: phases.map((phase) => `第${phase.num}阶段`),
      ...axisStyle(),
      axisLabel: { color: CHART.muted, fontSize: 11 },
    },
    series: [
      {
        type: 'bar',
        barWidth: 13,
        data: phases.map((phase) => ({
          value: 1,
          itemStyle: { color: statusHex(phase.status), borderRadius: [0, 4, 4, 0] },
          label: {
            show: true,
            position: 'right',
            formatter: PHASE_STATUS_LABEL[phase.status] ?? phase.status,
            color: CHART.ink,
            fontSize: 11,
          },
        })),
      },
    ],
  };
}

export function segmentBarOption(segments: Array<{ name: string; revenue_yi: number; yoy_pct: number }>): EChartsOption {
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number; value: number }>;
        const item = segments[list[0].dataIndex];
        return `${item.name}<br/>收入：${item.revenue_yi} 亿元<br/>同比：${item.yoy_pct}%`;
      },
    },
    grid: { left: 12, right: 24, top: 20, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: segments.map((item) => item.name), ...axisStyle() },
    yAxis: { type: 'value', name: '亿元', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
    series: [
      {
        type: 'bar',
        barWidth: 30,
        data: segments.map((item) => ({
          value: item.revenue_yi,
          itemStyle: { color: item.revenue_yi >= 10 ? CHART.accent : CHART.accentSoft, borderRadius: [6, 6, 0, 0] },
        })),
        label: {
          show: true,
          position: 'top',
          color: CHART.ink,
          fontSize: 11,
          formatter: (params: unknown) => {
            const p = params as { dataIndex: number };
            const item = segments[p.dataIndex];
            return `${item.revenue_yi} 亿元\n同比 ${item.yoy_pct}%`;
          },
        },
      },
    ],
  };
}

export function employeeDonutOption(employees: Record<string, unknown>): EChartsOption {
  const entries: Array<[string, string]> = [
    ['production', '生产人员'],
    ['sales', '销售人员'],
    ['technical', '技术人员'],
    ['finance', '财务人员'],
    ['admin', '行政人员'],
  ];
  const colors = ['#0f8f8f', '#1f5f9e', '#6b4fa1', '#b06f00', '#7a8591'];
  const data = entries.map(([key, name], index) => ({
    name,
    value: Number(employees[key] ?? 0),
    itemStyle: { color: colors[index] },
  }));
  return {
    ...baseChart(),
    tooltip: { ...(baseChart().tooltip as object), trigger: 'item', formatter: '{b}：{c} 人（{d}%）' },
    legend: { ...legendStyle(), bottom: 0, left: 'center' },
    title: {
      text: String(employees.total ?? ''),
      subtext: '员工总数',
      left: 'center',
      top: '34%',
      textAlign: 'center',
      textStyle: { fontSize: 26, fontWeight: 600, color: CHART.ink, fontFamily: FONT_FAMILY },
      subtextStyle: { fontSize: 11, color: CHART.muted, fontFamily: FONT_FAMILY },
    },
    series: [
      {
        type: 'pie',
        radius: ['48%', '68%'],
        center: ['50%', '44%'],
        itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
        label: { show: false },
        data,
      },
    ],
  };
}

export function herbBarOption(
  herbs: Array<{ name: string; latin: string; amount_g_per_batch: number; traditional_role: string }>,
): EChartsOption {
  const sorted = [...herbs].sort((a, b) => b.amount_g_per_batch - a.amount_g_per_batch);
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number; value: number }>;
        const herb = sorted[list[0].dataIndex];
        return `${herb.name}（${herb.latin}）<br/>每1000片：${herb.amount_g_per_batch} g<br/>${herb.traditional_role}`;
      },
    },
    grid: { left: 12, right: 48, top: 10, bottom: 8, containLabel: true },
    xAxis: { type: 'value', name: 'g/批', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
    yAxis: {
      type: 'category',
      inverse: true,
      data: sorted.map((herb) => herb.name),
      ...axisStyle(),
    },
    series: [
      {
        type: 'bar',
        barWidth: 15,
        data: sorted.map((herb) => ({
          value: herb.amount_g_per_batch,
          itemStyle: {
            color: herb.name === '陈皮' ? CHART.navy : CHART.accent,
            borderRadius: [0, 4, 4, 0],
          },
        })),
        label: { show: true, position: 'right', color: CHART.ink, fontSize: 11, formatter: '{c} g' },
      },
    ],
  };
}

export function financialTrendOption(
  trend: Array<{ year: number; revenue: number; net_profit: number; note?: string }>,
): EChartsOption {
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>;
        const item = trend[list[0].dataIndex];
        return `${item.year} 年<br/>营业收入：${item.revenue} 亿元<br/>归母净利润：${item.net_profit} 亿元${item.note ? `<br/>${item.note}` : ''}`;
      },
    },
    legend: { ...legendStyle(), top: 0, left: 0 },
    grid: { left: 12, right: 16, top: 34, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: trend.map((item) => `${item.year}`), ...axisStyle() },
    yAxis: { type: 'value', name: '亿元', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
    series: [
      {
        name: '营业收入',
        type: 'bar',
        barWidth: 26,
        itemStyle: { color: CHART.accent, borderRadius: [5, 5, 0, 0] },
        label: { show: true, position: 'top', color: CHART.ink, fontSize: 11 },
        data: trend.map((item) => item.revenue),
      },
      {
        name: '归母净利润',
        type: 'line',
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { color: CHART.navy, width: 2 },
        itemStyle: { color: CHART.navy },
        label: { show: true, position: 'bottom', color: CHART.navy, fontSize: 11 },
        data: trend.map((item) => item.net_profit),
      },
    ],
  };
}

export function productOutputOption(products: MarketProductRow[]): EChartsOption {
  return {
    ...baseChart(),
    tooltip: { ...(baseChart().tooltip as object), trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { ...legendStyle(), top: 0, left: 0, data: ['生产量', '销售量', '库存量'] },
    grid: { left: 12, right: 28, top: 34, bottom: 8, containLabel: true },
    xAxis: { type: 'value', name: '万盒', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
    yAxis: {
      type: 'category',
      inverse: true,
      data: products.map((item) => item.name),
      ...axisStyle(),
      axisLabel: { color: CHART.muted, fontSize: 11, width: 96, overflow: 'break' },
    },
    series: [
      {
        name: '生产量',
        type: 'bar',
        barGap: '10%',
        itemStyle: { color: CHART.accent },
        data: products.map((item) => item.production),
      },
      {
        name: '销售量',
        type: 'bar',
        itemStyle: { color: CHART.navy },
        data: products.map((item) => item.sales),
      },
      {
        name: '库存量',
        type: 'bar',
        itemStyle: { color: '#c4a14a' },
        data: products.map((item) => item.inventory),
      },
    ],
  };
}

export function peerScatterOption(rows: Array<Record<string, unknown>>): EChartsOption {
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { data: [number, number, string, number, number] };
        return `${p.data[2]}（${p.data[3]} 年）<br/>营业收入：${p.data[0]} 亿元<br/>整体毛利率：${p.data[1]}%<br/>工业毛利率：${p.data[4]}%`;
      },
    },
    grid: { left: 12, right: 30, top: 26, bottom: 12, containLabel: true },
    xAxis: {
      type: 'log',
      name: '营业收入（亿元，对数轴）',
      nameLocation: 'middle',
      nameGap: 26,
      nameTextStyle: { color: CHART.muted, fontSize: 11 },
      ...axisStyle(),
    },
    yAxis: {
      type: 'value',
      name: '整体毛利率（%）',
      nameTextStyle: { color: CHART.muted, fontSize: 11 },
      ...axisStyle(),
    },
    series: [
      {
        type: 'scatter',
        symbolSize: 15,
        data: rows.map((row) => [
          Number(row.revenue_yi),
          Number(row.overall_gross_margin_pct),
          String(row.name),
          Number(row.year),
          Number(row.industrial_gross_margin_pct),
        ]),
        itemStyle: {
          color: (params: { dataIndex: number }) =>
            String(rows[params.dataIndex]?.name) === '华润江中' ? CHART.accent : CHART.navy,
        },
        label: {
          show: true,
          position: 'right',
          color: CHART.ink,
          fontSize: 11,
          formatter: (params: unknown) => String((params as { data: unknown[] }).data[2]),
        },
      },
    ],
  };
}

export function advantageRadarOption(items: AdvantageItem[]): EChartsOption {
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'item',
      formatter: () => {
        return items.map((item) => `${item.name}：${item.score} 分（${item.score_confidence}）`).join('<br/>');
      },
    },
    radar: {
      center: ['50%', '52%'],
      radius: '62%',
      indicator: items.map((item) => ({ name: `${item.name}\n${item.score}分`, max: 5 })),
      axisName: { color: CHART.muted, fontSize: 10, lineHeight: 14 },
      splitNumber: 5,
      splitArea: { areaStyle: { color: ['#ffffff', '#f7fafc'] } },
      splitLine: { lineStyle: { color: CHART.grid } },
      axisLine: { lineStyle: { color: CHART.grid } },
    },
    series: [
      {
        type: 'radar',
        symbol: 'circle',
        symbolSize: 5,
        data: [
          {
            value: items.map((item) => item.score),
            name: '项目组评分',
            lineStyle: { color: CHART.accent, width: 2 },
            itemStyle: { color: CHART.accent },
            areaStyle: { color: 'rgba(15, 143, 143, 0.18)' },
          },
        ],
      },
    ],
  };
}

export function scoreGaugeOption(score: number, confidence: string): EChartsOption {
  return {
    ...baseChart(),
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 5,
        splitNumber: 5,
        radius: '92%',
        center: ['50%', '56%'],
        axisLine: { lineStyle: { width: 14, color: [[0.4, '#cbd5e1'], [0.7, '#f0c36d'], [1, CHART.accent]] } },
        pointer: { width: 5, length: '58%', itemStyle: { color: CHART.navy } },
        axisTick: { distance: -18, length: 5, lineStyle: { color: '#94a3b8' } },
        splitLine: { distance: -20, length: 10, lineStyle: { color: '#64748b' } },
        axisLabel: { distance: 18, color: CHART.muted, fontSize: 10 },
        title: { offsetCenter: [0, '76%'], fontSize: 11, color: CHART.muted },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '36%'],
          formatter: (value: number) => `${value.toFixed(1)} / 5`,
          fontSize: 24,
          fontWeight: 600,
          color: CHART.accent,
          fontFamily: FONT_FAMILY,
        },
        data: [{ value: score, name: '总体评分' }],
      } as never,
    ],
  };
}

export function qualityStatusOption(elements: Array<{ status: string }>): EChartsOption {
  const counts = new Map<string, number>();
  for (const element of elements) {
    counts.set(element.status, (counts.get(element.status) ?? 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: '{b}<br/>{c} 项质量要素',
    },
    grid: { left: 12, right: 36, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', ...axisStyle(), minInterval: 1 },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(([status]) => status),
      ...axisStyle(),
      axisLabel: { color: CHART.muted, fontSize: 11, width: 190, overflow: 'break' },
    },
    series: [
      {
        type: 'bar',
        barWidth: 13,
        data: rows.map(([status, count], index) => ({
          value: count,
          itemStyle: { color: qualityStatusColor(status, index), borderRadius: [0, 4, 4, 0] },
        })),
        label: { show: true, position: 'right', color: CHART.ink, fontSize: 11 },
      },
    ],
  };
}

export function rdInvestmentOption(rd: Record<string, unknown>): EChartsOption {
  const year2024 = rd['2024'] as { investment_yi: number; intensity_pct: number } | undefined;
  const year2025 = rd['2025'] as { investment_yi: number; intensity_pct: number } | undefined;
  const years = ['2024', '2025'];
  const investment = [year2024?.investment_yi ?? 0, year2025?.investment_yi ?? 0];
  const intensity = [year2024?.intensity_pct ?? 0, year2025?.intensity_pct ?? 0];
  return {
    ...baseChart(),
    tooltip: { ...(baseChart().tooltip as object), trigger: 'axis' },
    legend: { ...legendStyle(), top: 0, left: 0 },
    grid: { left: 12, right: 12, top: 34, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: years, ...axisStyle() },
    yAxis: [
      { type: 'value', name: '亿元', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
      { type: 'value', name: '%', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle(), splitLine: { show: false } },
    ],
    series: [
      {
        name: '研发投入（亿元）',
        type: 'bar',
        barWidth: 28,
        itemStyle: { color: CHART.accent, borderRadius: [5, 5, 0, 0] },
        label: { show: true, position: 'top', color: CHART.ink, fontSize: 11 },
        data: investment,
      },
      {
        name: '研发强度（%）',
        type: 'line',
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { color: CHART.navy, width: 2 },
        itemStyle: { color: CHART.navy },
        label: { show: true, position: 'bottom', color: CHART.navy, fontSize: 11 },
        data: intensity,
      },
    ],
  };
}

export function capacityBarOption(capacity: Record<string, unknown>): EChartsOption {
  const scale = (capacity.existing_product_scale as Record<string, string> | undefined) ?? {};
  const rows = Object.entries(scale)
    .filter(([name]) => name !== '合计')
    .map(([name, value]) => ({ name, value: Number.parseFloat(String(value)) }))
    .filter((row) => Number.isFinite(row.value));
  return {
    ...baseChart(),
    tooltip: {
      ...(baseChart().tooltip as object),
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>;
        const row = rows[list[0].dataIndex];
        return `${row.name}<br/>${row.value} 亿片/年（环评现有工程产品规模，非实际产量）`;
      },
    },
    grid: { left: 12, right: 52, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', name: '亿片/年', nameTextStyle: { color: CHART.muted, fontSize: 11 }, ...axisStyle() },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map((row) => row.name),
      ...axisStyle(),
    },
    series: [
      {
        type: 'bar',
        barWidth: 14,
        data: rows.map((row) => row.value),
        itemStyle: { color: '#b06f00', borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', color: CHART.ink, fontSize: 11, formatter: '{c}' },
      },
    ],
  };
}

export const GRADE_KEYS: EvidenceGrade[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
