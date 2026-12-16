import { useState } from 'react';
import { Alert, Button, Collapse, Descriptions, Divider, Drawer, Tag } from 'antd';
import { ExportOutlined, FileTextOutlined, LinkOutlined, RightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useResearch } from '../services/dataContext';
import { useSourceDrawer } from '../services/sourceDrawerContext';
import { citationsForSource, groupCitations, type CitationGroup, type SourceCitation } from '../services/sourceIndex';
import { citationPath } from '../services/citationLinks';
import { credibilityTier } from '../services/sourceStats';
import { SourceGradeTag } from './SourceGradeTag';

function clip(text: string, max = 160): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

function CitationGroupBlock({ group }: { group: CitationGroup }) {
  const navigate = useNavigate();
  const { closeSource } = useSourceDrawer();
  const [showAllRecords, setShowAllRecords] = useState(false);
  const [showAllFields, setShowAllFields] = useState(false);

  const records = showAllRecords ? group.records : group.records.slice(0, 6);
  const hiddenRecords = group.records.length - records.length;

  const go = (fields: SourceCitation[]) => {
    const target = citationPath(fields[0]);
    if (!target) return;
    closeSource();
    navigate(target);
  };

  return (
    <div className="space-y-3">
      {records.map((record) => {
        const fields = showAllFields ? record.fields : record.fields.slice(0, 3);
        const hiddenFields = record.fields.length - fields.length;
        const target = citationPath(record.fields[0]);
        return (
          <div key={`${record.recordPath}|${record.recordLabel}`} className="rounded-lg border border-line bg-surfaceAlt/50 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink" title={record.recordLabel}>
                  {record.recordLabel}
                </div>
                <div className="mt-0.5 break-all font-mono text-[10px] text-muted/80">{record.recordPath || '（模块级）'}</div>
              </div>
              {target ? (
                <Button size="small" type="text" icon={<RightOutlined />} onClick={() => go(record.fields)}>
                  定位
                </Button>
              ) : null}
            </div>
            <div className="mt-2 space-y-1">
              {fields.map((field, index) => (
                <div key={`${field.fieldPath}|${index}`} className="flex gap-2 text-xs leading-relaxed">
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-muted ring-1 ring-line">
                    {field.fieldLabel}
                  </span>
                  <span className="min-w-0 text-ink/80">{clip(field.fieldValue)}</span>
                </div>
              ))}
              {hiddenFields > 0 ? (
                <button type="button" className="text-xs text-accent-dark hover:underline" onClick={() => setShowAllFields(true)}>
                  该记录还有 {hiddenFields} 处引用，展开查看
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
      {hiddenRecords > 0 ? (
        <button type="button" className="text-xs text-accent-dark hover:underline" onClick={() => setShowAllRecords(true)}>
          本模块还有 {hiddenRecords} 条引用记录，展开查看
        </button>
      ) : null}
    </div>
  );
}

export function SourceDetailDrawer() {
  const { sourceId, closeSource } = useSourceDrawer();
  const { data, sourceIndex } = useResearch();
  const navigate = useNavigate();
  const source = sourceId ? data.sources.sources.find((item) => item.id === sourceId) : undefined;

  if (!source) {
    return (
      <Drawer
        open={Boolean(sourceId)}
        onClose={closeSource}
        width="min(720px, 100vw)"
        title="来源详情"
      >
        <Alert type="warning" showIcon message={`未找到来源：${sourceId ?? '（空）'}`} description="请检查来源 ID 或重新运行数据构建脚本。" />
      </Drawer>
    );
  }

  const base = import.meta.env.BASE_URL || './';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  const evidenceEntry = data.manifest?.evidence?.[source.id];
  const localHref = evidenceEntry?.exists ? `${prefix}${evidenceEntry.url}` : null;
  const isImage = /\.(png|jpe?g|webp|gif)$/i.test(source.local_file ?? '');
  const isPdf = /\.pdf$/i.test(source.local_file ?? '');
  const citations = citationsForSource(sourceIndex, source.id);
  const groups = groupCitations(citations);
  const humanReview = data.sources.human_review;

  const statusTag = (ok: boolean, label: string) => (
    <Tag color={ok ? 'success' : 'default'} className="m-0">
      {label}
    </Tag>
  );

  return (
    <Drawer
      open
      onClose={closeSource}
      width="min(720px, 100vw)"
      title={
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-accent-dark">{source.id}</span>
            <SourceGradeTag grade={source.type} label={source.type_label} />
          </div>
          <span className="text-sm font-semibold leading-snug text-ink">{source.title}</span>
        </div>
      }
      extra={
        <Button
          size="small"
          type="link"
          onClick={() => {
            closeSource();
            navigate(`/sources?id=${encodeURIComponent(source.id)}`);
          }}
        >
          在来源中心查看
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {statusTag(source.desk_checked, source.desk_checked ? '文件/页面级已核对' : '未做页面级核对')}
          {statusTag(source.human_checked, source.human_checked ? '人工已复核' : '未人工复核')}
          {statusTag(source.field_checked, source.field_checked ? '现场已核实' : '现场未核实')}
        </div>

        {humanReview ? (
          <Alert
            type="info"
            showIcon
            message="核实状态口径"
            description={
              <span className="text-xs leading-relaxed">
                {humanReview.completed_at} 由{humanReview.reviewer}复查来源台账：{humanReview.result}（人工已复核{' '}
                {humanReview.sources_human_checked} 条，现场核实 {humanReview.sources_field_checked} 条）。人工复查为来源台账条目复查，不代表已取得现场数据。
              </span>
            }
          />
        ) : null}

        <Descriptions
          bordered
          size="small"
          column={1}
          styles={{ label: { width: 110, color: '#5d7286', fontSize: 12 }, content: { fontSize: 12 } }}
          items={[
            { key: 'id', label: '来源 ID', children: <span className="font-mono">{source.id}</span> },
            { key: 'title', label: '来源标题', children: source.title },
            { key: 'publisher', label: '发布机构', children: source.publisher || '未注明' },
            { key: 'type', label: '证据等级', children: <SourceGradeTag grade={source.type} label={source.type_label} /> },
            { key: 'published', label: '发布时间', children: source.published || '未注明' },
            { key: 'period', label: '数据期间', children: source.period || '未注明' },
            { key: 'accessed', label: '访问日期', children: source.accessed || '未注明' },
            {
              key: 'credibility',
              label: '可信度',
              children: (
                <span>
                  <span className="mr-1.5 rounded bg-surfaceAlt px-1.5 py-0.5 text-[11px] font-medium">
                    {credibilityTier(source.credibility)}
                  </span>
                  {source.credibility}
                </span>
              ),
            },
            { key: 'local_file', label: '本地证据', children: source.local_file || '无本地证据文件' },
            {
              key: 'url',
              label: '原始链接',
              children: source.url ? (
                <a href={source.url} target="_blank" rel="noreferrer" className="break-all text-accent-dark hover:underline">
                  <LinkOutlined /> {source.url} <ExportOutlined className="text-[10px]" />
                </a>
              ) : (
                '无外部链接'
              ),
            },
          ]}
        />

        <div>
          <div className="mb-1.5 text-sm font-semibold text-ink">关键陈述</div>
          <p className="rounded-lg bg-surfaceAlt p-3 text-sm leading-relaxed text-ink/90">{source.key_statement || '未提供'}</p>
        </div>

        <div>
          <div className="mb-1.5 text-sm font-semibold text-ink">核对说明</div>
          <p className="rounded-lg bg-surfaceAlt p-3 text-xs leading-relaxed text-ink/80">{source.verification_note || '未填写核对说明'}</p>
        </div>

        <div>
          <div className="mb-1.5 text-sm font-semibold text-ink">本地证据文件</div>
          {localHref ? (
            <div className="space-y-2">
              {isImage ? (
                <a href={localHref} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-line">
                  <img src={localHref} alt={`来源 ${source.id} 的本地证据图片`} className="max-h-96 w-full object-contain bg-surfaceAlt" />
                </a>
              ) : null}
              <a
                href={localHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-1.5 text-xs font-medium text-accent-dark hover:border-accent/50"
              >
                <FileTextOutlined />
                {isImage ? '在新窗口查看原图' : isPdf ? '打开本地证据 PDF' : '打开本地证据文件'}
                <ExportOutlined className="text-[10px]" />
              </a>
            </div>
          ) : (
            <p className="text-xs text-muted">该来源未登记本地证据文件，仅保留原始链接与文字摘录。</p>
          )}
        </div>

        <Divider className="!my-2" />

        <div>
          <div className="mb-1 text-sm font-semibold text-ink">反向追溯：被以下数据引用</div>
          <p className="mb-3 text-xs text-muted">
            共 {citations.length} 处引用，涉及 {groups.length} 个模块。包含来源标识、证据与来源字段及正文中的来源 ID 提及。
          </p>
          {groups.length === 0 ? (
            <p className="text-xs text-muted">暂无模块数据引用该来源。</p>
          ) : (
            <Collapse
              key={source.id}
              size="small"
              defaultActiveKey={groups.length === 1 || citations.length <= 20 ? [groups[0].moduleId] : []}
              items={groups.map((group) => ({
                key: group.moduleId,
                label: (
                  <span className="text-sm">
                    <span className="font-medium">{group.moduleLabel}</span>
                    <span className="ml-2 text-xs text-muted">
                      {group.records.length} 条记录 · {group.count} 处引用
                    </span>
                  </span>
                ),
                children: <CitationGroupBlock group={group} />,
              }))}
            />
          )}
        </div>
      </div>
    </Drawer>
  );
}
