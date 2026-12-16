import { useEffect, useMemo, useState } from 'react';
import { App, Button, Drawer, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DownloadOutlined, ToolOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { buildEquipmentLinks } from '../services/analysis';
import { buildEquipmentCsv } from '../services/exports';
import { downloadCsv } from '../utils/csv';
import { capacityBarOption } from '../charts/options';
import type { JsonObject } from '../types/data';

const FACILITY_LABELS: Array<[string, string]> = [
  ['main_base', '主要基地'],
  ['location', '地址'],
  ['area', '面积（官网口径）'],
  ['built', '建成投用'],
  ['main_bases_public', '公开基地信息'],
  ['licensed_scope', '许可生产范围'],
  ['cleanroom_class', '洁净级别'],
  ['hvac', '空调净化系统（HVAC）'],
  ['water_system', '水系统'],
  ['warehouse', '仓储'],
  ['line_layout', '产线布局'],
  ['digital_platform', '数字化平台'],
];

const DIGITAL_LABELS: Array<[string, string]> = [
  ['mes_scope', 'MES（制造执行系统）范围'],
  ['pat_scope', 'PAT（过程分析技术）范围'],
  ['integration', '系统集成'],
  ['automation', '自动化水平'],
  ['recognition', '监管/行业认可'],
  ['literature_clue', '文献线索'],
  ['source_note', '来源说明'],
];

export default function EquipmentPage() {
  useFocusParam('focus');
  const { message } = App.useApp();
  const { data } = useResearch();
  const { equipment, process, market } = data;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('all');
  const [showAllReference, setShowAllReference] = useState(false);

  useEffect(() => {
    if (
      focusParam &&
      (equipment.confirmed_equipment.some((item) => item.id === focusParam) ||
        equipment.reference_equipment.some((item) => item.id === focusParam))
    ) {
      setSelectedId(focusParam);
      setShowAllReference(true);
    }
  }, [focusParam, equipment.confirmed_equipment, equipment.reference_equipment]);

  const selectEquipment = (id: string | null) => {
    setSelectedId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('focus', id);
    else next.delete('focus');
    setSearchParams(next, { replace: true });
  };

  const selectedConfirmed = equipment.confirmed_equipment.find((item) => item.id === selectedId);
  const selectedReference = equipment.reference_equipment.find((item) => item.id === selectedId);

  const links = useMemo(() => buildEquipmentLinks(equipment, process), [equipment, process]);
  const linkById = useMemo(() => new Map(links.map((link) => [link.equipmentId, link])), [links]);
  const linkedProcessNodeIds = useMemo(
    () => new Set(links.filter((link) => link.nature === 'enterprise').flatMap((link) => link.processNodeIds)),
    [links],
  );

  const categories = useMemo(
    () => ['all', ...new Set(equipment.confirmed_equipment.map((item) => item.category))],
    [equipment.confirmed_equipment],
  );
  const filteredConfirmed = useMemo(
    () =>
      category === 'all'
        ? equipment.confirmed_equipment
        : equipment.confirmed_equipment.filter((item) => item.category === category),
    [category, equipment.confirmed_equipment],
  );
  const referenceList = showAllReference
    ? equipment.reference_equipment
    : equipment.reference_equipment.slice(0, 3);

  const capacityOption = useMemo(
    () => capacityBarOption(market.capacity_2026_eia),
    [market.capacity_2026_eia],
  );

  const exportEquipment = () => {
    const file = buildEquipmentCsv(equipment, process);
    downloadCsv(file.filename, file.content);
    message.success(`已导出「${file.filename}」，共 ${file.rowCount} 行`);
  };

  const capacityColumns: ColumnsType<JsonObject> = [
    { title: '生产线', dataIndex: 'line', key: 'line' },
    { title: '产品', dataIndex: 'product', key: 'product' },
    { title: '设计产能', dataIndex: 'capacity', key: 'capacity' },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 90,
      render: (value: unknown) => <SourceChips ids={[String(value)]} max={2} />,
    },
  ];

  const lineMappingColumns: ColumnsType<JsonObject> = [
    { title: '批准文号', dataIndex: 'approval_number', key: 'approval_number', width: 120 },
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 100 },
    { title: '2019 GMP 线（历史）', dataIndex: '2019_gmp_line', key: '2019_gmp_line' },
    { title: '2026 备案', dataIndex: '2026_filing', key: '2026_filing' },
    { title: '第三方摘要', dataIndex: 'third_party_summary', key: 'third_party_summary' },
    { title: '说明', dataIndex: 'note', key: 'note' },
  ];

  const selectedLink = selectedId ? linkById.get(selectedId) : undefined;

  const processLinkButtons = (nodeIds: string[]) => (
    <div className="flex flex-wrap gap-1.5">
      {nodeIds.map((nodeId) => {
        const node = process.nodes.find((item) => item.id === nodeId);
        if (!node) return null;
        return (
          <Button
            key={nodeId}
            size="small"
            onClick={() => navigate(`/process?node=${encodeURIComponent(nodeId)}`)}
          >
            工序 {String(node.order).padStart(2, '0')} · {node.short}
          </Button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 D · 生产设备"
        title="生产设备：企业公开设备与行业参考设备"
        description={equipment.disclaimer}
        actions={
          <>
            <Button type="primary" icon={<DownloadOutlined />} onClick={exportEquipment}>
              导出设备 CSV
            </Button>
            <SourceChips ids={equipment.source_ids} max={6} label="本模块来源" />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="企业公开设备" value={equipment.confirmed_equipment.length} hint="有企业公告/报告证据的设备或系统" tone="accent" />
        <KpiCard label="行业参考设备" value={equipment.reference_equipment.length} hint="用于专业解释，非企业实际机型" tone="warn" />
        <KpiCard label="已关联工序的企业设备" value={linkedProcessNodeIds.size} hint="严格按工序 equipment 文本匹配" />
        <KpiCard label="企业设备条目" value={equipment.confirmed_equipment.length} hint="覆盖压片/制粒/包衣/包装/提取/数字化" />
      </div>

      <Note tone="warn" title="数据边界">
        {equipment.confirmed_equipment_note} {equipment.reference_equipment_note}
      </Note>

      <SectionCard
        title="企业公开设备"
        subtitle="只列企业公开文件能确认的设备、品牌/型号与所在车间/基地；不把行业机型冒充企业实际配置。"
        extra={
          <div className="flex flex-wrap gap-1.5">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  category === item
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-white text-muted hover:border-accent/50 hover:text-accent-dark'
                }`}
              >
                {item === 'all' ? '全部' : item}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredConfirmed.map((item) => (
            <div key={item.id} className="rounded-lg border border-line bg-white p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-ink">{item.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {item.brand} · {item.model} · {item.location}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="!m-0">{item.category}</Tag>
                  <DataNatureBadge label="企业公开设备" />
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/85">{item.function}</p>
              <div className="mt-2 text-[11px] leading-relaxed text-muted">{item.public_evidence}</div>
              <div className="mt-2">
                <SourceChips ids={item.source_ids} max={8} />
              </div>
              <div className="mt-2 text-[11px] leading-relaxed text-muted">{item.line_note}</div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
                <span className="text-[11px] font-medium text-muted">关联工序</span>
                {linkById.get(item.id)?.processNodeIds.length ? (
                  processLinkButtons(linkById.get(item.id)?.processNodeIds ?? [])
                ) : linkById.get(item.id)?.crossCutting.length ? (
                  <span className="text-[11px] text-muted">
                    跨工序系统：{(linkById.get(item.id)?.crossCutting ?? []).join(' / ')}
                  </span>
                ) : (
                  <span className="text-[11px] text-muted">公开数据未定位到具体工序</span>
                )}
                <Button className="ml-auto" size="small" type="link" onClick={() => selectEquipment(item.id)}>
                  查看详情
                </Button>
              </div>
            </div>
          ))}
        </div>
        {filteredConfirmed.length === 0 ? <p className="text-sm text-muted">该类别没有企业公开设备记录。</p> : null}
      </SectionCard>

      <SectionCard
        title="行业参考设备"
        subtitle="用于解释口服固体制剂的设备基础与参数概念；不得作为华润江中实际设备、实际产能或运行参数。"
        extra={<DataNatureBadge label="行业参考" />}
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {referenceList.map((item) => (
            <div key={item.id} className="rounded-lg border border-orange-200 bg-orange-50/40 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-ink">{item.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {item.brand} · {item.model}
                  </div>
                </div>
                <DataNatureBadge label="行业参考设备" />
              </div>
              <div className="mt-2 rounded bg-white/70 p-2 text-xs leading-relaxed text-ink/85">
                <span className="font-semibold text-muted">厂商公开技术参数：</span>
                {item.spec}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/85">{item.relevance}</p>
              <div className="mt-2">
                <SourceChips ids={item.source_ids} max={6} />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-orange-200/60 pt-2.5">
                <span className="text-[11px] font-medium text-muted">对应工序（按用途示意）</span>
                {processLinkButtons(linkById.get(item.id)?.processNodeIds ?? [])}
                <Button className="ml-auto" size="small" type="link" onClick={() => selectEquipment(item.id)}>
                  查看详情
                </Button>
              </div>
            </div>
          ))}
        </div>
        {!showAllReference && equipment.reference_equipment.length > 3 ? (
          <div className="mt-3 text-center">
            <Button onClick={() => setShowAllReference(true)}>展开全部 {equipment.reference_equipment.length} 项行业参考设备</Button>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="设备—工序关联"
        subtitle="设备公告只能定位到车间/基地，不能定位到 0.8g Z20013220 的特定产线或批次；跨工序系统单独说明。"
      >
        <div className="space-y-2">
          {links.map((link) => (
            <div key={link.equipmentId} className="grid grid-cols-1 gap-2 rounded-lg border border-line bg-surfaceAlt/30 p-3 sm:grid-cols-[230px_1fr]">
              <div>
                <div className="text-xs font-semibold text-ink">{link.equipmentName}</div>
                <div className="mt-1">
                  <DataNatureBadge label={link.natureLabel} />
                </div>
              </div>
              <div>
                {link.processNodeIds.length > 0 ? (
                  processLinkButtons(link.processNodeIds)
                ) : link.crossCutting.length > 0 ? (
                  <div className="text-xs text-ink/80">跨工序系统：{link.crossCutting.join(' / ')}（未给出逐工序映射）</div>
                ) : (
                  <div className="text-xs text-muted">未定位到具体工序</div>
                )}
                <div className="mt-1.5 text-[11px] leading-relaxed text-muted">{link.note}</div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        id="equipment-facility"
        title="厂房设施与数字化平台"
        subtitle="许可证范围、厂房设施与 MES/PAT 公开线索；洁净级别、HVAC、水系统及验证参数未公开。"
        extra={<SourceChips ids={(equipment.facility.source_ids as string[] | undefined) ?? []} max={10} />}
      >
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {FACILITY_LABELS.map(([key, label]) => (
            <div key={key}>
              <div className="kpi-label">{label}</div>
              <div className="mt-1 text-xs leading-relaxed text-ink/85">{String(equipment.facility[key] ?? '未公开')}</div>
            </div>
          ))}
        </div>
        <Note className="mt-3" tone="warn">{String(equipment.facility.license_note ?? '')}</Note>
        <Note className="mt-2" tone="muted">{String(equipment.facility.area_note ?? '')}</Note>
        <Note className="mt-2" tone="muted">{String(equipment.facility.line_mapping_2026_note ?? '')}</Note>
        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-ink">数字化与智能制造公开线索</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {DIGITAL_LABELS.map(([key, label]) => (
              <div key={key} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                <div className="text-xs font-semibold text-ink">{label}</div>
                <div className="mt-1 text-xs leading-relaxed text-ink/80">{String(equipment.digital[key] ?? '未公开')}</div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <div className="mb-1.5 text-xs font-semibold text-ink">公开披露下的验证与数据完整性缺口</div>
            <BulletList items={(equipment.digital.verification_gaps as string[] | undefined) ?? []} tone="danger" />
          </div>
          <div className="mt-2">
            <SourceChips ids={(equipment.digital.source_ids as string[] | undefined) ?? []} max={10} />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="equipment-capacity"
        title="产线映射与产能口径"
        subtitle="2019 年设计产能已过时（证书到期），2026 年环评规模为设计/申报口径；二者与 2025 年实际产销量不可相互替代。"
      >
        <div className="mb-2 text-sm font-semibold text-ink">2026 年产线/场地备案线索</div>
        <div className="overflow-x-auto">
          <Table<JsonObject>
            rowKey={(record) => `${String(record.approval_number)}-${String(record.spec)}`}
            columns={lineMappingColumns}
            dataSource={(equipment.line_mapping_2026.rows as unknown as JsonObject[]) ?? []}
            pagination={false}
            size="small"
            scroll={{ x: 980 }}
          />
        </div>
        <Note className="mt-2" tone="warn">{equipment.line_mapping_2026.workshop_number_note}</Note>
        <Note className="mt-2" tone="warn">{equipment.line_mapping_2026.capacity_warning}</Note>
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">2019 年设计产能（历史证书，已到期）</div>
            <div className="overflow-x-auto">
              <Table<JsonObject>
                rowKey={(record) => `${String(record.line)}-${String(record.product)}`}
                columns={capacityColumns}
                dataSource={(equipment.capacity_2019.rows as unknown as JsonObject[]) ?? []}
                pagination={false}
                size="small"
              />
            </div>
            <Note className="mt-2" tone="warn">{equipment.capacity_2019.note}</Note>
            <Note className="mt-2" tone="warn">{equipment.capacity_2019.calculation_warning}</Note>
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold text-ink">2026 年环评现有工程产品规模</div>
            <EChart option={capacityOption} height={280} />
            <Note className="mt-2" tone="warn">{String(equipment.capacity_2026_eia.note ?? '')}</Note>
            <div className="mt-2 text-[11px] text-muted">
              数据源：{String(equipment.capacity_2026_eia.source ?? '')}；合计 {String(market.capacity_2026_eia.existing_product_scale?.合计 ?? '')}。
              该数值为现有工程产品规模，不是实际产量、有效产能或产能利用率。
            </div>
          </div>
        </div>
      </SectionCard>

      <Drawer
        open={Boolean(selectedConfirmed || selectedReference)}
        onClose={() => selectEquipment(null)}
        width="min(700px, 100vw)"
        title={
          selectedConfirmed || selectedReference ? (
            <div>
              <div className="text-base font-semibold text-ink">{(selectedConfirmed ?? selectedReference)?.name}</div>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-normal text-muted">
                <DataNatureBadge label={selectedConfirmed ? '企业公开设备' : '行业参考设备'} />
                <span>{(selectedConfirmed ?? selectedReference)?.brand} · {(selectedConfirmed ?? selectedReference)?.model}</span>
              </div>
            </div>
          ) : (
            '设备详情'
          )
        }
      >
        {selectedConfirmed ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {[
                ['设备类别', selectedConfirmed.category],
                ['所在位置', selectedConfirmed.location],
                ['设备状态', selectedConfirmed.status],
                ['品牌 / 型号', `${selectedConfirmed.brand} / ${selectedConfirmed.model}`],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <div className="kpi-label">{String(label)}</div>
                  <div className="mt-1 text-sm text-ink">{String(value)}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">设备用途</div>
              <p className="text-sm leading-relaxed text-ink/85">{selectedConfirmed.function}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">公开证据</div>
              <p className="rounded-lg bg-surfaceAlt p-3 text-xs leading-relaxed text-ink/80">{selectedConfirmed.public_evidence}</p>
            </div>
            <Note tone="warn">{selectedConfirmed.line_note}</Note>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">可反向查看的工序</div>
              {selectedLink?.processNodeIds.length ? (
                processLinkButtons(selectedLink.processNodeIds)
              ) : selectedLink?.crossCutting.length ? (
                <div className="text-xs text-ink/80">跨工序系统：{selectedLink.crossCutting.join(' / ')}（未给出逐工序映射）</div>
              ) : (
                <div className="text-xs text-muted">公开数据未定位到具体工序。</div>
              )}
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">来源</div>
              <SourceChips ids={selectedConfirmed.source_ids} max={12} />
            </div>
          </div>
        ) : selectedReference ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              <div>
                <div className="kpi-label">品牌</div>
                <div className="mt-1 text-sm text-ink">{selectedReference.brand}</div>
              </div>
              <div>
                <div className="kpi-label">型号</div>
                <div className="mt-1 text-sm text-ink">{selectedReference.model}</div>
              </div>
            </div>
            <Note tone="warn">行业参考设备，不是华润江中实际机型；不得用于估算企业产能、运行参数或产能利用率。</Note>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">厂商公开技术参数</div>
              <p className="rounded-lg bg-surfaceAlt p-3 text-sm leading-relaxed text-ink/85">{selectedReference.spec}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">与本研究的专业相关性</div>
              <p className="text-sm leading-relaxed text-ink/85">{selectedReference.relevance}</p>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">按用途示意的对应工序</div>
              {processLinkButtons(selectedLink?.processNodeIds ?? [])}
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">来源</div>
              <SourceChips ids={selectedReference.source_ids} max={12} />
            </div>
          </div>
        ) : null}
      </Drawer>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <ToolOutlined />
        设备模块全部来源（{equipment.source_ids.length} 条）
        <SourceChips ids={equipment.source_ids} max={8} />
      </div>
    </div>
  );
}
