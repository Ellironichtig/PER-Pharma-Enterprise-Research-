import type { JsonObject } from '../types/data';
import { BulletList } from './BulletList';
import { SourceChips } from './SourceChips';

const KEY_LABELS: Record<string, string> = {
  completed_at: '核对日期',
  question: '核对问题',
  finding: '核对发现',
  status: '核对状态',
  evidence: '证据',
  license: '许可证',
  gmp: 'GMP 检查',
  sales_unit: '销售单位',
  capacity_2019: '2019 年设计产能',
  name_change: '名称变更',
  line_mapping: '产线映射',
  workshop_number: '车间编号',
  inspection: '检查情况',
  quality_system: '质量体系',
  c_line: 'C 线状态',
  gaps: '证据缺口',
  authorization: '企业授权',
  public_reverification: '公开资料复核',
  caveat: '限制说明',
  decision: '项目决定',
};

const SOURCE_ID = /^[A-G]-\d{2}$/;

function labelFor(key: string): string {
  return KEY_LABELS[key] ?? key;
}

function isSourceIdArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === 'string' && SOURCE_ID.test(item));
}

/**
 * Render a stage verification block (question / finding / status / evidence)
 * without losing the original wording or source ids.
 */
export function VerificationDetails({ data }: { data: JsonObject }) {
  const entries = Object.entries(data ?? {});
  const completedAt = data?.completed_at;

  return (
    <div className="space-y-3">
      {completedAt ? <div className="text-xs text-muted">核对日期：{String(completedAt)}</div> : null}
      {entries
        .filter(([key]) => key !== 'completed_at')
        .map(([key, value]) => {
          if (isSourceIdArray(value)) {
            return (
              <div key={key} className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-ink">{labelFor(key)}</span>
                <SourceChips ids={value} max={12} />
              </div>
            );
          }
          if (Array.isArray(value)) {
            return (
              <div key={key}>
                <div className="mb-1 text-xs font-semibold text-ink">{labelFor(key)}</div>
                <BulletList items={value.map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))} />
              </div>
            );
          }
          if (value && typeof value === 'object') {
            const record = value as JsonObject;
            if ('question' in record || 'finding' in record || 'status' in record) {
              return (
                <div key={key} className="rounded-lg border border-line bg-surfaceAlt/50 p-3.5">
                  <div className="text-sm font-semibold text-ink">{labelFor(key)}</div>
                  {record.question ? (
                    <div className="mt-2 text-xs leading-relaxed text-ink/90">
                      <span className="font-medium text-muted">问题：</span>
                      {String(record.question)}
                    </div>
                  ) : null}
                  {record.finding ? (
                    <div className="mt-1.5 text-xs leading-relaxed text-ink/90">
                      <span className="font-medium text-muted">发现：</span>
                      {String(record.finding)}
                    </div>
                  ) : null}
                  {record.status ? (
                    <div className="mt-1.5 text-xs leading-relaxed text-ink/90">
                      <span className="font-medium text-muted">状态：</span>
                      {String(record.status)}
                    </div>
                  ) : null}
                  {record.evidence && Array.isArray(record.evidence) ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-muted">证据</span>
                      <SourceChips ids={record.evidence as string[]} max={12} />
                    </div>
                  ) : null}
                </div>
              );
            }
            return (
              <div key={key}>
                <div className="mb-1 text-xs font-semibold text-ink">{labelFor(key)}</div>
                <pre className="max-h-64 overflow-auto rounded-lg bg-surfaceAlt p-3 text-[11px] leading-relaxed text-ink/80">
                  {JSON.stringify(record, null, 2)}
                </pre>
              </div>
            );
          }
          return (
            <div key={key} className="text-xs leading-relaxed text-ink/90">
              <span className="font-semibold text-muted">{labelFor(key)}：</span>
              {String(value ?? '未注明')}
            </div>
          );
        })}
    </div>
  );
}
