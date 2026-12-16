import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Drawer, Select } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useResearch } from '../services/dataContext';
import { useGlobalFilters } from '../services/globalFilters';
import {
  activeFilterCount,
  EMPTY_SOURCE_FILTERS,
  filterSourceList,
  normalizeFilters,
  type SourceFilters,
} from '../services/sourceFilters';
import {
  collectYears,
  CREDIBILITY_TIERS,
  credibilityTier,
  publishedYear,
  VERIFICATION_OPTIONS,
  type VerificationState,
} from '../services/sourceStats';
import type { EvidenceGrade } from '../types/data';

export function GlobalFilterDrawer() {
  const { data, sourceIndex, gradeMeta, sourceStats } = useResearch();
  const { filters, setFilters, clearFilters, drawerOpen, closeDrawer, activeCount } = useGlobalFilters();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<SourceFilters>(() => normalizeFilters(filters));

  useEffect(() => {
    if (drawerOpen) setDraft(normalizeFilters(filters));
  }, [drawerOpen, filters]);

  const sources = data.sources.sources;
  const years = useMemo(() => {
    const list = collectYears(sources);
    if (sources.some((source) => !publishedYear(source.published))) list.push('未注明年份');
    return list;
  }, [sources]);
  const publishers = useMemo(() => {
    const tiers = CREDIBILITY_TIERS.filter((tier) => sources.some((source) => credibilityTier(source.credibility) === tier));
    return tiers;
  }, [sources]);
  const matchCount = useMemo(
    () => filterSourceList(sources, draft, sourceIndex, '').length,
    [sources, draft, sourceIndex],
  );

  const apply = () => {
    setFilters(draft);
    closeDrawer();
    navigate('/sources');
  };
  const clear = () => {
    const empty = normalizeFilters(EMPTY_SOURCE_FILTERS);
    setDraft(empty);
    clearFilters();
    closeDrawer();
    navigate('/sources');
  };

  return (
    <Drawer
      open={drawerOpen}
      onClose={closeDrawer}
      width="min(460px, 100vw)"
      title={
        <span className="flex items-center gap-2">
          <FilterOutlined className="text-accent-dark" />
          全局筛选
          {activeCount > 0 ? <span className="text-xs font-normal text-muted">已启用 {activeCount} 项</span> : null}
        </span>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button onClick={clear}>清除筛选</Button>
          <Button type="primary" onClick={apply}>
            应用到来源中心
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <Alert
          type="info"
          showIcon
          message="筛选作用范围"
          description="模块筛选仅在“来源与可信度”页面生效；证据等级、可信度、核实状态与年份筛选同时作用于全站来源标识和来源中心。"
        />

        <div>
          <div className="field-label">研究模块</div>
          <Select
            allowClear
            className="w-full"
            placeholder="全部模块（选择 H 来源台账时等价于全部来源）"
            value={draft.moduleId}
            onChange={(value) => setDraft((current) => ({ ...current, moduleId: value }))}
            options={data.project.modules.map((module) => ({
              value: module.id,
              label: `${module.letter} ${module.label}${module.id === 'sources' ? '（全部来源）' : ''}`,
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
            value={draft.grades}
            onChange={(value: EvidenceGrade[]) => setDraft((current) => ({ ...current, grades: value }))}
            options={gradeMeta.map((meta) => ({
              value: meta.grade,
              label: `${meta.grade} ${meta.label}（${sourceStats.byType[meta.grade] ?? 0}）`,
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
            value={draft.credibility}
            onChange={(value: string[]) => setDraft((current) => ({ ...current, credibility: value }))}
            options={publishers.map((tier) => ({
              value: tier,
              label: `${tier}（${sources.filter((source) => credibilityTier(source.credibility) === tier).length}）`,
            }))}
          />
        </div>

        <div>
          <div className="field-label">核实状态（多选，需同时满足）</div>
          <Select
            mode="multiple"
            allowClear
            className="w-full"
            placeholder="全部核实状态"
            value={draft.verification}
            onChange={(value: VerificationState[]) => setDraft((current) => ({ ...current, verification: value }))}
            options={VERIFICATION_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
        </div>

        <div>
          <div className="field-label">发布年份（多选，任一满足）</div>
          <Select
            mode="multiple"
            allowClear
            className="w-full"
            placeholder="全部年份"
            value={draft.years}
            onChange={(value: string[]) => setDraft((current) => ({ ...current, years: value }))}
            options={years.map((year) => ({ value: year, label: year }))}
          />
        </div>

        <div className="rounded-lg border border-line bg-surfaceAlt px-3.5 py-3 text-sm">
          预计匹配来源：<strong className="text-accent-dark">{matchCount}</strong> / {sources.length} 条
        </div>
      </div>
    </Drawer>
  );
}
