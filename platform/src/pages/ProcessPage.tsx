import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { App, Button, Drawer, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DownloadOutlined, ExperimentOutlined } from '@ant-design/icons';
import { ReactFlow, ReactFlowProvider, Background, MarkerType, Panel, useReactFlow, type Edge } from '@xyflow/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EChart } from '../components/EChart';
import { KpiCard } from '../components/KpiCard';
import { Note } from '../components/Note';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { SourceChips } from '../components/SourceChips';
import { BulletList } from '../components/BulletList';
import { DataNatureBadge } from '../components/DataNatureBadge';
import {
  PROCESS_NODE_TYPES,
  processStatusColor,
  type GroupFlowNode,
  type ProcessFlowNode,
} from '../components/ProcessNodeCard';
import { useResearch } from '../services/dataContext';
import { useFocusParam } from '../hooks/useFocusParam';
import {
  analyzeParameter,
  buildEquipmentLinks,
  confirmedEquipmentForNodeText,
  summarizeNodeParameters,
  summarizeProcess,
} from '../services/analysis';
import { buildProcessParametersCsv } from '../services/exports';
import { downloadCsv } from '../utils/csv';
import type { ConfirmedEquipment, ProcessDoc, ProcessNode, ProcessParameter, RiskChainItem } from '../types/data';
import { qualityStatusOption } from '../charts/options';

const GROUP_COLORS = ['#1f5f9e', '#0f8f8f', '#a44a1d', '#6b4fa1', '#b06f00'];
const X_GAP = 286;
const Y_GAP = 112;

type AnyFlowNode = ProcessFlowNode | GroupFlowNode;

interface FlowCanvasProps {
  nodes: AnyFlowNode[];
  edges: Edge[];
  onSelect: (id: string | null) => void;
}

function FlowCanvasInner({ nodes, edges, onSelect }: FlowCanvasProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  return (
    <div className="h-[520px] w-full overflow-hidden rounded-lg border border-line bg-surfaceAlt/40 sm:h-[640px] xl:h-[720px]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={PROCESS_NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.06, maxZoom: 1 }}
        minZoom={0.35}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        panOnScroll
        onNodeClick={(_, node) => {
          if (node.type === 'process') onSelect(node.id);
        }}
        onPaneClick={() => onSelect(null)}
      >
        <Background gap={18} color="#dbe4ec" />
        <Panel position="top-right" className="!m-2 flex flex-wrap gap-1">
          <Button size="small" onClick={() => zoomIn()}>
            放大
          </Button>
          <Button size="small" onClick={() => zoomOut()}>
            缩小
          </Button>
          <Button size="small" onClick={() => fitView({ padding: 0.06, maxZoom: 1 })}>
            适应画布
          </Button>
        </Panel>
        <Panel position="bottom-left" className="!m-2 rounded bg-white/90 px-2 py-1 text-[10px] text-muted shadow-sm ring-1 ring-line">
          虚线 = 按 order 生成的工序顺序骨架，不代表企业实际物流/支路连接
        </Panel>
      </ReactFlow>
    </div>
  );
}

function FlowCanvas(props: FlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}

function buildFlow(process: ProcessDoc, selectedId: string | null, confirmedEquipment: ConfirmedEquipment[]) {
  const positions = new Map<string, { x: number; y: number }>();
  let carriedRow = 0;
  let direction = 1;

  process.groups.forEach((group, groupIndex) => {
    const groupNodes = process.nodes
      .filter((node) => node.group === group.id)
      .sort((a, b) => a.order - b.order);
    if (groupNodes.length === 0) return;
    groupNodes.forEach((node, index) => {
      positions.set(node.id, {
        x: groupIndex * X_GAP,
        y: (carriedRow + direction * index) * Y_GAP,
      });
    });
    const lastRow = carriedRow + direction * (groupNodes.length - 1);
    carriedRow = lastRow;
    direction = -direction;
  });

  const lanes: GroupFlowNode[] = process.groups.map((group, index) => ({
    id: `lane-${group.id}`,
    type: 'lane',
    position: { x: index * X_GAP, y: -84 },
    data: { label: group.name, range: group.range, color: GROUP_COLORS[index % GROUP_COLORS.length] },
    draggable: false,
    selectable: false,
    focusable: false,
    connectable: false,
  }));

  const flowNodes: ProcessFlowNode[] = [...process.nodes]
    .sort((a, b) => a.order - b.order)
    .map((node) => {
      const stats = summarizeNodeParameters(node);
      const hasEquipment = node.equipment.some(
        (text) => confirmedEquipmentForNodeText(text, confirmedEquipment).length > 0,
      );
      return {
        id: node.id,
        type: 'process',
        position: positions.get(node.id) ?? { x: 0, y: 0 },
        data: {
          processNode: node,
          paramCount: stats.total,
          gapCount: stats.gapCount,
          hasEquipment,
        },
        selected: node.id === selectedId,
        draggable: false,
        ariaLabel: `工序 ${node.order} ${node.name}`,
      };
    });

  const sorted = [...process.nodes].sort((a, b) => a.order - b.order);
  const edges: Edge[] = [];
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const from = sorted[index];
    const to = sorted[index + 1];
    const fromPos = positions.get(from.id) ?? { x: 0, y: 0 };
    const toPos = positions.get(to.id) ?? { x: 0, y: 0 };
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    let sourceHandle = 'right';
    let targetHandle = 'left';
    if (Math.abs(dx) >= Math.abs(dy)) {
      sourceHandle = 'right';
      targetHandle = 'left';
    } else if (dy > 0) {
      sourceHandle = 'bottom';
      targetHandle = 'top';
    } else {
      sourceHandle = 'top';
      targetHandle = 'bottom';
    }
    edges.push({
      id: `order-${from.id}-${to.id}`,
      source: from.id,
      target: to.id,
      sourceHandle,
      targetHandle,
      type: 'smoothstep',
      style: { stroke: '#8fa3b5', strokeWidth: 1.5, strokeDasharray: '6 4' },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#8fa3b5', width: 14, height: 14 },
      selectable: false,
      focusable: false,
    });
  }

  return { nodes: [...lanes, ...flowNodes] as AnyFlowNode[], edges };
}

function matchRiskChains(node: ProcessNode, chains: RiskChainItem[]): RiskChainItem[] {
  return chains.filter(
    (chain) =>
      chain.process.includes(node.short) ||
      chain.process.includes(node.name) ||
      node.name.includes(chain.process),
  );
}

function DrawerSection({
  title,
  children,
  extra,
}: {
  title: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {extra}
      </div>
      {children}
    </div>
  );
}

interface ParameterRow extends ProcessParameter {
  natureLabel: string;
  sourceIds: string[];
}

const PARAMETER_COLUMNS: ColumnsType<ParameterRow> = [
  { title: '参数', dataIndex: 'label', key: 'label', width: 120, render: (value: string) => <span className="font-medium text-ink">{value}</span> },
  { title: '数值 / 描述', dataIndex: 'value', key: 'value' },
  {
    title: '数据性质',
    dataIndex: 'natureLabel',
    key: 'natureLabel',
    width: 110,
    render: (value: string) => <DataNatureBadge label={value} />,
  },
  {
    title: '依据',
    key: 'basis',
    width: 190,
    render: (_: unknown, record) => (
      <div>
        <div className="text-[11px] leading-relaxed text-muted">{record.basis || '未注明'}</div>
        <SourceChips ids={record.sourceIds} max={4} />
      </div>
    ),
  },
];

export default function ProcessPage() {
  useFocusParam('focus');
  const { message } = App.useApp();
  const { data } = useResearch();
  const { process, equipment, quality } = data;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const nodeParam = searchParams.get('node');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (nodeParam && process.nodes.some((node) => node.id === nodeParam)) {
      setSelectedId(nodeParam);
    }
  }, [nodeParam, process.nodes]);

  const selectNode = (id: string | null) => {
    setSelectedId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('node', id);
    else next.delete('node');
    setSearchParams(next, { replace: true });
  };

  const selectedNode = selectedId ? process.nodes.find((node) => node.id === selectedId) : undefined;

  const flow = useMemo(
    () => buildFlow(process, selectedId, equipment.confirmed_equipment),
    [process, selectedId, equipment.confirmed_equipment],
  );
  const summary = useMemo(() => summarizeProcess(process), [process]);
  const equipmentLinks = useMemo(() => buildEquipmentLinks(equipment, process), [equipment, process]);
  const linkedEquipmentCount = equipmentLinks.filter(
    (link) => link.nature === 'enterprise' && link.processNodeIds.length > 0,
  ).length;

  const { count: gapCount } = useMemo(() => {
    let count = 0;
    for (const node of process.nodes) {
      for (const parameter of node.parameters) {
        if (analyzeParameter(parameter).isGap) count += 1;
      }
    }
    return { count };
  }, [process.nodes]);

  const exportParameters = () => {
    const file = buildProcessParametersCsv(process);
    downloadCsv(file.filename, file.content);
    message.success(`已导出「${file.filename}」，共 ${file.rowCount} 行`);
  };

  const parameterRows: ParameterRow[] = selectedNode
    ? selectedNode.parameters.map((parameter) => {
        const analysis = analyzeParameter(parameter);
        return { ...parameter, natureLabel: analysis.natureLabel, sourceIds: analysis.sourceIds };
      })
    : [];

  const matchedRisks = selectedNode ? matchRiskChains(selectedNode, quality.risk_chain) : [];
  const selectedGroup = selectedNode
    ? process.groups.find((group) => group.id === selectedNode.group)?.name ?? selectedNode.group
    : '';

  const equipmentTexts = selectedNode
    ? selectedNode.equipment.map((text) => ({
        text,
        matches: confirmedEquipmentForNodeText(text, equipment.confirmed_equipment),
      }))
    : [];

  const groupRiskOption = useMemo(() => qualityStatusOption(quality.element_matrix), [quality.element_matrix]);

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="模块 C · 生产工艺"
        title="生产工艺：13 道工序交互流程"
        description={`${process.route_basis} ${process.route_status}`}
        actions={
          <>
            <Button type="primary" icon={<DownloadOutlined />} onClick={exportParameters}>
              导出工艺参数 CSV
            </Button>
            <SourceChips ids={process.source_ids} max={6} label="本模块来源" />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        <KpiCard label="工序节点" value={summary.nodes} hint={`${summary.groups} 个工艺阶段`} tone="accent" />
        <KpiCard label="工艺参数条目" value={summary.parameters} hint="来自工序参数记录" />
        <KpiCard
          label="未公开/待核实参数"
          value={gapCount}
          hint="含 G 类依据或明确未公开"
          tone={gapCount > 0 ? 'warn' : 'ok'}
        />
        <KpiCard label="跨工序系统" value={process.cross_cutting.length} hint="MES / PAT / QA / EHS / 版本控制" />
        <KpiCard label="企业设备线索" value={linkedEquipmentCount} hint="可关联到本模块企业公开设备" />
      </div>

      <Note tone="warn" title="工艺流程图的阅读边界">
        {process.route_note} 本页节点之间的虚线由工序顺序字段 <code className="font-mono">order</code> 派生，仅表示法定工艺顺序骨架，
        不表示企业实际物流连接、并联支路或连续生产；<strong>干燥</strong>节点为药典给出的法定可选路径。
        点击任意工序节点或下方工序清单查看该工序的详情、参数、设备线索、质量控制与来源。
      </Note>

      <SectionCard
        title="交互式生产工艺流程"
        subtitle="节点按工序顺序排列；点击节点打开右侧详情抽屉；可缩放、拖动与适应画布。"
        extra={<span className="text-[11px] text-muted">节点 {summary.nodes} · 顺序骨架连线 {Math.max(summary.nodes - 1, 0)} 条</span>}
        bodyClassName="p-4"
      >
        <FlowCanvas nodes={flow.nodes} edges={flow.edges} onSelect={selectNode} />

        <div className="mt-4 rounded-lg border border-line bg-surfaceAlt/30 p-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold text-ink">工序清单</div>
            <span className="text-[11px] text-muted">点击查看详情</span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {process.groups.map((group) => {
              const nodes = process.nodes
                .filter((node) => node.group === group.id)
                .sort((a, b) => a.order - b.order);
              return (
                <div key={group.id}>
                  <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted">
                    {group.name} · {group.range}
                  </div>
                  <div className="space-y-1">
                    {nodes.map((node) => {
                      const stats = summarizeNodeParameters(node);
                      const active = selectedId === node.id;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => selectNode(node.id)}
                          className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                            active
                              ? 'border-accent/60 bg-accent-light'
                              : 'border-transparent bg-white hover:border-line hover:shadow-sm'
                          }`}
                        >
                          <span className="mt-0.5 font-mono text-[10px] font-semibold text-muted">
                            {String(node.order).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-ink" title={node.name}>
                              {node.name}
                            </span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                              <span style={{ color: processStatusColor(node.status) }}>{node.status}</span>
                              <span>参数 {stats.total}</span>
                              {stats.gapCount > 0 ? <span className="text-amber-700">待核实 {stats.gapCount}</span> : null}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        id="process-cross-cutting"
        title="跨工序系统与质量边界"
        subtitle="MES（制造执行系统）、PAT（过程分析技术）、QA（质量保证）、EHS（环境健康安全）等跨工序系统；公开数据未给出逐工序映射。"
        extra={<ExperimentOutlined className="text-accent-dark" />}
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {process.cross_cutting.map((cross) => (
            <div key={cross.name} className="rounded-lg border border-line bg-surfaceAlt/40 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{cross.name}</div>
                <SourceChips ids={[...new Set([...(cross.evidence ?? []), ...(cross.source_ids ?? [])])]} max={8} />
              </div>
              <div className="mt-1.5 text-xs leading-relaxed text-ink/85">{cross.scope}</div>
              <Note className="mt-2" tone="muted">{cross.verification}</Note>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="GMP 质量要素状态概览"
        subtitle="来自质量模块 22 项要素的状态分布；提醒读者工艺参数与质量控制、验证状态的证据边界。"
        extra={<Button type="link" onClick={() => navigate('/quality')}>前往 GMP 与质量模块</Button>}
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
          <EChart option={groupRiskOption} height={330} />
          <div className="space-y-2.5 text-xs leading-relaxed text-ink/80">
            <Note tone="warn">
              工艺数据说明的是“药典工艺骨架、企业公开设备/系统线索与专利/文献参考”的组合；
              商业批量、CPP 范围、收率、验证状态和批记录未公开，不得把专利实施例或药典制法当作企业商业工艺。
            </Note>
            <Note tone="muted">
              CPP（关键工艺参数）：影响关键质量属性的工艺变量，如温度、压力、时间、转速。CQA（关键质量属性）：
              对产品质量有直接影响的属性，如含量、片重差异、崩解时限、水分。两者关系需通过工艺验证确认，本页仅为公开线索。
            </Note>
            <div className="text-[11px] text-muted">
              证据等级：A 企业官方公开 · B 政府及监管部门公开 · C 学术论文/专业文献/专利 · E 行业参考 · F 计算数据 · G 暂时无法获得。
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="专业术语解释"
        subtitle="首次出现的外文缩写与中文含义；用于课堂展示与报告答辩。"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[
            ['CPP', '关键工艺参数（Critical Process Parameters）', '对关键质量属性有影响的工艺变量；需通过工艺验证确定控制范围。本页 CPP 为公开资料线索，不是企业商业 CPP 范围。'],
            ['CQA', '关键质量属性（Critical Quality Attributes）', '对产品质量有直接影响的物理、化学、生物学或微生物学属性；如含量、片重差异、崩解时限、水分。'],
            ['GMP', '药品生产质量管理规范（Good Manufacturing Practice）', '药品生产和质量管理的基本要求；法规要求不等于企业已执行的事实。'],
            ['QA', '质量保证（Quality Assurance）', '体系性保障活动，覆盖文件、偏差、变更、CAPA、批放行等。'],
            ['QC', '质量控制（Quality Control）', '按标准进行检验与检查，如含量测定、片重、崩解时限、微生物限度。'],
            ['CAPA', '纠正和预防措施（Corrective and Preventive Action）', '对偏差/投诉进行根因分析、纠正、预防和有效性验证；生产偏差 CAPA 执行记录未公开。'],
          ].map(([abbr, name, text]) => (
            <div key={abbr} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
              <div className="text-xs font-semibold text-accent-dark">
                {abbr} · {name}
              </div>
              <div className="mt-1 text-xs leading-relaxed text-muted">{text}</div>
            </div>
          ))}
        </div>
      </SectionCard>

      <Drawer
        open={Boolean(selectedNode)}
        onClose={() => selectNode(null)}
        width="min(780px, 100vw)"
        title={
          selectedNode ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-normal text-muted">
                <span className="font-mono text-accent-dark">工序 {String(selectedNode.order).padStart(2, '0')}</span>
                <span>·</span>
                <span>{selectedGroup}</span>
                <span
                  className="rounded px-1.5 py-0.5 font-medium"
                  style={{
                    color: processStatusColor(selectedNode.status),
                    backgroundColor: `${processStatusColor(selectedNode.status)}14`,
                  }}
                >
                  {selectedNode.status}
                </span>
              </div>
              <div className="text-base font-semibold leading-snug text-ink">{selectedNode.name}</div>
            </div>
          ) : (
            '工序详情'
          )
        }
      >
        {selectedNode ? (
          <div className="space-y-5">
            <DrawerSection title="工序目的">
              <p className="text-sm leading-relaxed text-ink/90">{selectedNode.purpose}</p>
            </DrawerSection>

            <DrawerSection title="工序来源与证据" extra={<SourceChips ids={selectedNode.source_ids} max={12} />}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                证据字段：
                <SourceChips ids={selectedNode.evidence ?? []} max={12} emptyText="未列出 evidence 字段" />
              </div>
            </DrawerSection>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DrawerSection title="输入材料">
                <BulletList items={selectedNode.inputs ?? []} />
              </DrawerSection>
              <DrawerSection title="输出结果">
                <BulletList items={selectedNode.outputs ?? []} />
              </DrawerSection>
            </div>

            <DrawerSection title="相关设备（公开线索）">
              <div className="space-y-2">
                {equipmentTexts.map((item, index) => (
                  <div key={index} className="rounded-lg border border-line bg-surfaceAlt/40 p-3">
                    <div className="text-xs leading-relaxed text-ink/85">{item.text}</div>
                    {item.matches.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.matches.map((equipmentItem) => (
                          <Button
                            key={equipmentItem.id}
                            size="small"
                            type="primary"
                            ghost
                            onClick={() => navigate(`/equipment?focus=${encodeURIComponent(equipmentItem.id)}`)}
                          >
                            查看设备：{equipmentItem.name}
                          </Button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
                {equipmentTexts.length === 0 ? <p className="text-sm text-muted">该工序未列出设备线索。</p> : null}
              </div>
              <Note className="mt-2" tone="muted">
                设备公告只能证明设备存在、品牌/型号或车间/基地归属，不能证明用于 0.8g Z20013220 的特定产线或批次；
                MES/PAT 为跨工序系统，公开数据未给出逐工序映射。
              </Note>
            </DrawerSection>

            <DrawerSection
              title={`工艺参数（${parameterRows.length} 项）`}
              extra={<span className="text-[11px] text-muted">可公开 / 专利文献 / 未公开分类</span>}
            >
              <div className="overflow-x-auto">
                <Table<ParameterRow>
                  rowKey={(record) => `${record.label}-${record.value}`}
                  columns={PARAMETER_COLUMNS}
                  dataSource={parameterRows}
                  pagination={false}
                  size="small"
                  scroll={{ x: 720 }}
                  locale={{ emptyText: '该工序未列出参数；请以数据缺口说明为准。' }}
                />
              </div>
              <Note className="mt-2" tone="muted">
                数据性质判定：依据含 G 类或文本标明“未公开/未取得/待核实”归为未公开/待核实；依据含 C 类或专利/文献标识归为专利/文献参考；
                其余公开资料依据。专利实施例不等于商业 CPP。
              </Note>
            </DrawerSection>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DrawerSection title="关键工艺参数 CPP（公开线索）">
                <BulletList items={selectedNode.cpp ?? []} />
              </DrawerSection>
              <DrawerSection title="关键质量属性 CQA（公开线索）">
                <BulletList items={selectedNode.cqa ?? []} />
              </DrawerSection>
            </div>

            <DrawerSection title="质量控制项目（QC）">
              <BulletList items={selectedNode.qc ?? []} />
            </DrawerSection>

            {matchedRisks.length > 0 ? (
              <DrawerSection title="关联质量风险链">
                <div className="space-y-2">
                  {matchedRisks.map((risk) => (
                    <div key={risk.process} className="rounded-lg border border-line bg-surfaceAlt/40 p-3 text-xs leading-relaxed">
                      <div className="font-semibold text-ink">{risk.process}</div>
                      <div className="mt-1"><span className="font-medium text-muted">风险：</span>{risk.risk}</div>
                      <div className="mt-0.5"><span className="font-medium text-muted">质量影响：</span>{risk.quality_effect}</div>
                      <div className="mt-0.5"><span className="font-medium text-muted">控制思路：</span>{risk.control}</div>
                      <div className="mt-1.5"><SourceChips ids={risk.evidence} max={8} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-1 text-[11px] text-muted">质量风险链来自质量模块，属于专业分析，不是企业文件或已验证结论。</div>
              </DrawerSection>
            ) : null}

            <div className="space-y-2.5">
              <DrawerSection title="分析与证据边界">
                <div className="space-y-2">
                  <Note tone="muted">{selectedNode.analysis}</Note>
                  <Note tone="info" title="核实状态与限制">{selectedNode.verification}</Note>
                  <Note tone="warn" title="数据缺口">{selectedNode.gap}</Note>
                </div>
              </DrawerSection>
            </div>

            <div className="rounded-lg bg-surfaceAlt p-3 text-[11px] leading-relaxed text-muted">
              术语：CPP = 关键工艺参数；CQA = 关键质量属性；QC = 质量控制；GMP = 药品生产质量管理规范。
              该工序参数为公开资料线索，企业商业化批量、参数范围、验证状态与批记录未公开。
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
