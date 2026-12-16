import type { EChartsOption } from 'echarts';
import type { EvidenceGrade } from '../types/data';

export const GRADE_HEX: Record<EvidenceGrade, string> = {
  A: '#1f7a4d',
  B: '#1f5f9e',
  C: '#6b4fa1',
  D: '#b06f00',
  E: '#a44a1d',
  F: '#0f7a8a',
  G: '#7a8591',
};

export const CHART = {
  accent: '#0f8f8f',
  accentSoft: '#7fcfc9',
  navy: '#123147',
  ink: '#1f3345',
  muted: '#5d7286',
  grid: '#e4ecf2',
  axis: '#9fb0bf',
  surfaceAlt: '#f3f7f9',
  red: '#b42318',
  amber: '#b45309',
  green: '#1f7a4d',
  purple: '#6b4fa1',
};

export const FONT_FAMILY =
  '"IBM Plex Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

export function baseChart(): EChartsOption {
  return {
    animationDuration: 500,
    textStyle: { fontFamily: FONT_FAMILY, color: CHART.ink },
    tooltip: {
      confine: true,
      backgroundColor: 'rgba(12, 27, 42, 0.94)',
      borderWidth: 0,
      textStyle: { color: '#ffffff', fontSize: 12, fontFamily: FONT_FAMILY },
    },
    grid: { left: 16, right: 18, top: 36, bottom: 12, containLabel: true },
  };
}

export function axisStyle(): Record<string, unknown> {
  return {
    axisLine: { lineStyle: { color: CHART.axis } },
    axisTick: { show: false },
    axisLabel: { color: CHART.muted, fontSize: 11 },
    splitLine: { lineStyle: { color: CHART.grid, type: 'dashed' } },
  };
}

export function legendStyle(): Record<string, unknown> {
  return {
    textStyle: { color: CHART.muted, fontSize: 11 },
    itemWidth: 10,
    itemHeight: 10,
    icon: 'circle',
  };
}

export function statusHex(status: string): string {
  if (status === 'done') return CHART.green;
  if (status === 'partial') return CHART.accent;
  if (status === 'waived') return '#94a3b8';
  if (status === 'pending') return CHART.amber;
  return '#cbd5e1';
}

export const PHASE_STATUS_LABEL: Record<string, string> = {
  done: '已完成',
  partial: '部分完成',
  pending: '待开展',
  scaffold: '脚手架',
  waived: '按决定略过',
};

export function qualityStatusColor(status: string, index: number): string {
  if (status.includes('缺口')) return '#b45309';
  if (status.includes('体系') || status.includes('制度')) return CHART.accent;
  if (status.includes('较强') || status.includes('能力')) return CHART.green;
  if (status.includes('线索')) return '#1f5f9e';
  return ['#64748b', '#0f8f8f', '#6b4fa1', '#b06f00', '#1f5f9e', '#1f7a4d', '#a44a1d'][index % 7];
}
