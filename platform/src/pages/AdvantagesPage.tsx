import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Tag } from 'antd';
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
import { summarizeGrades } from '../services/analysis';
import { advantageRadarOption, scoreGaugeOption } from '../charts/options';
import { GRADE_ORDER } from '../services/grades';
import type { AdvantageItem } from '../types/data';

const STRENGTH_STYLE: Record<string, { bg: string; text: string }> = {
  strong: { bg: '#e6f4ec', text: '#1f7a4d' },
  medium: { bg: '#e4f4f3', text: '#0a6b6b' },
  emerging: { bg: '#fdf3e3', text: '#b45309' },
};

function scoreColor(score: number): string {
  if (score >= 4) return '#1f7a4d';
  if (score >= 3) return '#0f8f8f';
  return '#b45309';
}

export default function AdvantagesPage() {
  useFocusParam('focus');
  const { data, sourceIndex, sourceById } = useResearch();
  const { advantages } = data;
  const items = advantages.items;
  const scoring = advantages.scoring;
  const [searchParams, setSearchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [strengthFilter, setStrengthFilter] = useState<string>('all');

  useEffect(() => {
    if (focusParam && items.some((item) => item.id === focusParam)) {
      setSelectedId(focusParam);
    }
  }, [focusParam, items]);

  const selectItem = (id: string | null) => {
    setSelectedId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('focus', id);
    else next.delete('focus');
    setSearchParams(next, { replace: true });
  };

  const selected = selectedId ? items.find((item) => item.id === selectedId) : undefined;
  const radarOption = useMemo(() => advantageRadarOption(items), [items]);
  const gaugeOption = useMemo(
    () => scoreGaugeOption(scoring.overall_score, scoring.overall_confidence),
    [scoring.overall_score, scoring.overall_confidence],
  );

  const strengthLabels = useMemo(() => [...new Set(items.map((item) => item.strength))], [items]);
  const visibleItems = strengthFilter === 'all' ? items : items.filter((item) => item.strength === strengthFilter);
  const strongCount = items.filter((item) => item.strength_class === 'strong').length;
  const criteriaEntries = Object.entries(scoring.criteria ?? {}).sort((a, b) => Number(b[0]) - Number(a[0]));

  const gradeSummary = (item: AdvantageItem) => summarizeGrades(item.source_ids, sourceById);

  const citationsCount = (item: AdvantageItem) => item.source_ids.reduce((sum, id) => sum + (sourceIndex.bySource.get(id)?.length ?? 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 G · 竞争优势"
        title="企业竞争优势：证据链与项目组评分"
        description={advantages.overall}
        actions={<SourceChips ids={advantages.source_ids} max={6} label="本模块来源" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        <KpiCard label="总体评分" value={`${scoring.overall_score} / 5`} hint="10 项简单平均" tone="accent" />
        <KpiCard label="总体置信度" value={scoring.overall_confidence} hint="公开资料、阶段6略过、未做现场核实" tone="warn" />
        <KpiCard label="优势维度" value={items.length} hint="沿用 advantages.json 的 10 项证据链维度" />
        <KpiCard label="强优势条目" value={strongCount} hint="强度分类为“强”的条目" tone="ok" />
        <KpiCard label="风险条目" value={advantages.risks.length} hint="需关注的风险与限制" />
      </div>

      <Note tone="warn" title="评分性质">
        {scoring.method} 本评分含主观判断，不是财务评级、投资建议、审计结论或企业官方评价；阶段6未开展现场核实，所有评分均为公开资料判断。
      </Note>

      <SectionCard
        id="advantages-scoring"
        title="评分方法、总体结果与置信度"
        subtitle="1—5 分项目组评分；每项优势均保留企业资料、专业技术信息、数据支持、判断与限制。"
        extra={<DataNatureBadge label="项目组评分 · 公开资料判断" />}
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[280px_1fr_1fr]">
          <div>
            <EChart option={gaugeOption} height={250} />
            <div className="text-center text-[11px] text-muted">总体评分（1—5 分）· 置信度：{scoring.overall_confidence}</div>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">评分标准</div>
            <div className="space-y-1.5">
              {criteriaEntries.map(([score, criterion]) => (
                <div key={score} className="flex gap-2 rounded-lg bg-surfaceAlt/50 px-2.5 py-1.5 text-xs leading-relaxed">
                  <span className="font-mono font-semibold" style={{ color: scoreColor(Number(score)) }}>
                    {score} 分
                  </span>
                  <span className="text-ink/80">{criterion}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">评分限制</div>
            <BulletList items={scoring.limitations ?? []} tone="muted" />
            <div className="mt-3">
              <div className="mb-2 text-sm font-semibold text-ink">部分评分依据示例</div>
              <div className="space-y-1.5">
                {items.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-lg border border-line bg-surfaceAlt/40 px-2.5 py-1.5 text-xs leading-relaxed">
                    <span className="font-medium text-ink">{item.name}</span>
                    <span className="ml-1.5 font-mono" style={{ color: scoreColor(item.score) }}>
                      {item.score} 分
                    </span>
                    <span className="ml-1.5 text-muted">置信度 {item.score_confidence}</span>
                    <div className="mt-0.5 text-[11px] text-muted">{item.score_basis}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
          <EChart option={radarOption} height={380} />
          <div className="space-y-2.5">
            <Note tone="warn" title="阶段6略过的影响">
              {String(advantages.stage6_waiver?.decision ?? '')} {String(advantages.stage6_waiver?.impact ?? '')}
            </Note>
            <Note tone="muted">
              本研究数据采用 {items.length} 项优势维度，并沿用数据中的强度分类（强 / 中强 / 中 / 早期）；平台不把数据改写成其他分类体系。
            </Note>
            <div className="rounded-lg border border-line bg-surfaceAlt/40 p-3 text-xs leading-relaxed">
              <div className="mb-1.5 font-semibold text-ink">证据构成图例</div>
              <div className="grid grid-cols-1 gap-1.5 text-[11px] text-muted sm:grid-cols-2">
                {GRADE_ORDER.map((grade) => (
                  <div key={grade}>
                    <span className="font-mono font-semibold" style={{ color: '#0f8f8f' }}>{grade}</span>
                    ：{grade === 'A' && '企业官方公开（企业自述/披露）'}
                    {grade === 'B' && '政府及监管部门公开'}
                    {grade === 'C' && '学术论文、专业文献及专利'}
                    {grade === 'D' && '实地走访（当前无现场数据）'}
                    {grade === 'E' && '行业参考'}
                    {grade === 'F' && '根据公开数据计算'}
                    {grade === 'G' && '暂时无法获得'}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="优势维度与证据链"
        subtitle="点击卡片查看完整证据链、来源构成与反向引用；来源类型区分企业自述、监管公开、第三方文献与缺口。"
        extra={
          <div className="flex flex-wrap gap-1.5">
            {['all', ...strengthLabels].map((strength) => (
              <button
                key={strength}
                type="button"
                onClick={() => setStrengthFilter(strength)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  strengthFilter === strength
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-white text-muted hover:border-accent/50 hover:text-accent-dark'
                }`}
              >
                {strength === 'all' ? '全部' : strength}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {visibleItems.map((item) => {
            const summary = gradeSummary(item);
            const style = STRENGTH_STYLE[item.strength_class] ?? STRENGTH_STYLE.medium;
            return (
              <div key={item.id} id={item.id} className="rounded-lg border border-line bg-white p-3.5 scroll-mt-24">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink">{item.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span className="rounded px-1.5 py-0.5 font-medium" style={{ backgroundColor: style.bg, color: style.text }}>
                        {item.strength}
                      </span>
                      <span>置信度 {item.score_confidence}</span>
                      <span>引用 {citationsCount(item)} 处</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-semibold leading-none" style={{ color: scoreColor(item.score) }}>
                      {item.score}
                    </div>
                    <div className="text-[10px] text-muted">/ 5 分</div>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink/85">{item.judgment}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {GRADE_ORDER.filter((grade) => summary.counts[grade] > 0).map((grade) => (
                    <span key={grade} className="rounded bg-surfaceAlt px-1.5 py-0.5 font-mono text-[10px] text-muted">
                      {grade}×{summary.counts[grade]}
                    </span>
                  ))}
                  <SourceChips ids={item.source_ids} max={8} />
                </div>
                <div className="mt-2 rounded bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-900">
                  <span className="font-semibold">限制：</span>
                  {item.caveat}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
                  <span className="text-[11px] text-muted">评分依据：{item.score_basis}</span>
                  <Button size="small" type="link" onClick={() => selectItem(item.id)}>
                    查看证据链
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        {visibleItems.length === 0 ? <p className="text-sm text-muted">该强度分类下没有优势条目。</p> : null}
      </SectionCard>

      <SectionCard
        title="风险与限制"
        subtitle="来自 advantages.risks；这些风险本身也需按来源追溯。"
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {advantages.risks.map((risk) => (
            <div key={risk.name} className="rounded-lg border border-line bg-surfaceAlt/35 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{risk.name}</div>
                <SourceChips ids={risk.source_ids} max={6} />
              </div>
              <div className="mt-1 text-xs leading-relaxed text-ink/80">{risk.description}</div>
            </div>
          ))}
        </div>
      </SectionCard>

      <Drawer
        open={Boolean(selected)}
        onClose={() => selectItem(null)}
        width="min(720px, 100vw)"
        title={
          selected ? (
            <div className="flex items-center gap-3">
              <div>
                <div className="text-base font-semibold text-ink">{selected.name}</div>
                <div className="mt-0.5 text-[11px] font-normal text-muted">
                  {selected.strength} · 评分 {selected.score} / 5 · 置信度 {selected.score_confidence}
                </div>
              </div>
            </div>
          ) : (
            '优势证据链'
          )
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">项目组判断</div>
              <p className="rounded-lg bg-surfaceAlt p-3 text-sm leading-relaxed text-ink/85">{selected.judgment}</p>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {[
                ['企业资料（企业自述/披露）', selected.chain.company],
                ['专业技术信息', selected.chain.technical],
                ['数据支持', selected.chain.data],
                ['优势判断', selected.chain.judgment],
              ].map(([label, text]) => (
                <div key={label} className="rounded-lg border border-line bg-white p-3">
                  <div className="text-xs font-semibold text-accent-dark">{label}</div>
                  <div className="mt-1 text-xs leading-relaxed text-ink/85">{text}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">证据构成（按来源类型）</div>
              <div className="flex flex-wrap gap-1.5">
                {GRADE_ORDER.map((grade) => {
                  const count = gradeSummary(selected).counts[grade];
                  return (
                    <Tag key={grade} color={count > 0 ? 'cyan' : 'default'} className="!m-0">
                      {grade} 类：{count}
                    </Tag>
                  );
                })}
              </div>
              <div className="mt-2">
                <SourceChips ids={selected.source_ids} max={16} />
              </div>
              {gradeSummary(selected).missing.length > 0 ? (
                <Note className="mt-2" tone="warn">存在未解析来源 ID：{gradeSummary(selected).missing.join('、')}</Note>
              ) : null}
            </div>
            <Note tone="warn" title="限制与反证">{selected.caveat}</Note>
            {selected.stage6_limitation ? <Note tone="warn">{selected.stage6_limitation}</Note> : null}
            <div className="rounded-lg bg-surfaceAlt p-3 text-xs leading-relaxed">
              <span className="font-semibold text-ink">评分依据：</span>
              {selected.score_basis}
            </div>
            <Note tone="muted">
              评分是项目组基于公开资料的判断，含主观性；本页不是财务评级、投资建议或审计结论。
            </Note>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
