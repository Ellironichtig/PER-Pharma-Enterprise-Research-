import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { ProcessNode } from '../types/data';

export interface ProcessFlowData extends Record<string, unknown> {
  processNode: ProcessNode;
  paramCount: number;
  gapCount: number;
  hasEquipment: boolean;
}

export type ProcessFlowNode = Node<ProcessFlowData, 'process'>;

export interface GroupFlowData extends Record<string, unknown> {
  label: string;
  range: string;
  color: string;
}

export type GroupFlowNode = Node<GroupFlowData, 'lane'>;

export function processStatusColor(status: string): string {
  if (status.includes('可选')) return '#b45309';
  if (status.includes('企业')) return '#0a6b6b';
  if (status.includes('GMP')) return '#1f5f9e';
  if (status.includes('法定')) return '#1f7a4d';
  return '#64748b';
}

const SIDES = [
  { id: 'top', position: Position.Top },
  { id: 'right', position: Position.Right },
  { id: 'bottom', position: Position.Bottom },
  { id: 'left', position: Position.Left },
] as const;

function HiddenHandles() {
  return (
    <>
      {SIDES.map((side) => (
        <Handle
          key={`source-${side.id}`}
          id={side.id}
          type="source"
          position={side.position}
          isConnectable={false}
          style={{ opacity: 0, width: 4, height: 4, minWidth: 4, minHeight: 4, border: 'none' }}
        />
      ))}
      {SIDES.map((side) => (
        <Handle
          key={`target-${side.id}`}
          id={side.id}
          type="target"
          position={side.position}
          isConnectable={false}
          style={{ opacity: 0, width: 4, height: 4, minWidth: 4, minHeight: 4, border: 'none' }}
        />
      ))}
    </>
  );
}

export function ProcessNodeCard({ data, selected }: NodeProps<ProcessFlowNode>) {
  const node = data.processNode;
  const statusColor = processStatusColor(node.status);
  return (
    <div
      className={`w-[196px] cursor-pointer rounded-lg border-2 bg-white px-3 py-2 shadow-sm transition ${
        selected ? 'ring-2 ring-accent/50 ring-offset-1' : 'hover:shadow-md'
      }`}
      style={{ borderColor: selected ? '#0f8f8f' : statusColor }}
    >
      <HiddenHandles />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold text-muted">
          工序 {String(node.order).padStart(2, '0')}
        </span>
        <span
          className="max-w-[112px] truncate rounded px-1.5 py-0.5 text-[10px] font-medium leading-4"
          style={{ color: statusColor, backgroundColor: `${statusColor}12` }}
          title={node.status}
        >
          {node.status}
        </span>
      </div>
      <div className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-ink" title={node.name}>
        {node.name}
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-[10px] leading-4 text-muted">
        <span>参数 {data.paramCount}</span>
        {data.gapCount > 0 ? <span className="text-amber-700">待核实 {data.gapCount}</span> : null}
        {data.hasEquipment ? <span className="text-emerald-700">设备线索</span> : null}
      </div>
    </div>
  );
}

export function GroupHeaderNode({ data }: NodeProps<GroupFlowNode>) {
  return (
    <div className="pointer-events-none w-[196px] rounded-lg border border-line bg-white px-3 py-2 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: data.color }} />
        <span className="text-xs font-semibold text-ink">{data.label}</span>
      </div>
      <div className="mt-0.5 text-[10px] text-muted">工序 {data.range}</div>
    </div>
  );
}

export const PROCESS_NODE_TYPES = {
  process: ProcessNodeCard,
  lane: GroupHeaderNode,
};
