interface DataNatureBadgeProps {
  label: string;
  className?: string;
}

type Tone = 'public' | 'enterprise' | 'reference' | 'gap' | 'analysis' | 'default';

function toneFor(label: string): Tone {
  if (/行业参考|行业口径|行业数据|设计产能|环评/.test(label)) return 'reference';
  if (/未公开|缺口|待核实|未取得/.test(label)) return 'gap';
  if (/专业分析|推断|假设|专利|文献|项目组评分|企业自报/.test(label)) return 'analysis';
  if (/企业|企业公开/.test(label)) return 'enterprise';
  if (/法定|公开|药典|监管|政府/.test(label)) return 'public';
  return 'default';
}

const toneClass: Record<Tone, string> = {
  public: 'bg-sky-50 text-sky-800 border-sky-200',
  enterprise: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  reference: 'bg-orange-50 text-orange-800 border-orange-200',
  gap: 'bg-slate-100 text-slate-600 border-slate-200',
  analysis: 'bg-violet-50 text-violet-800 border-violet-200',
  default: 'bg-surfaceAlt text-muted border-line',
};

export function DataNatureBadge({ label, className = '' }: DataNatureBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium leading-4 ${toneClass[toneFor(label)]} ${className}`}
    >
      {label}
    </span>
  );
}
