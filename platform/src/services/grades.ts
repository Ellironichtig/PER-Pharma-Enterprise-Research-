import type { EvidenceGrade } from '../types/data';

export const GRADE_ORDER: EvidenceGrade[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/**
 * Usage notes are UI guidance consistent with the research data policy.
 * The grade labels themselves are parsed from project.json.data_policy so the
 * platform never drifts from the research ledger.
 */
export const GRADE_USAGE_NOTES: Record<EvidenceGrade, string> = {
  A: '企业官方公开数据。可证明企业公开披露了什么，不等同于第三方审计或现场核实。',
  B: '政府及监管部门公开数据。如药典、药监公告、环评、统计口径。',
  C: '学术论文、专业文献及专利。专利实施例与文献参数不等同于企业商业化工艺参数。',
  D: '实地走访数据。当前项目未开展现场核实，D-01 为空的占位条目。',
  E: '行业参考数据。不得当作企业实际生产参数或实际产能。',
  F: '根据公开数据计算或推算的数据。必须同时展示计算依据。',
  G: '暂时无法获得的数据。以资料缺口呈现，不自动补全。',
};

export interface GradeMeta {
  grade: EvidenceGrade;
  label: string;
  policy: string;
  note: string;
  colorVar: string;
}

const FALLBACK_LABELS: Record<EvidenceGrade, string> = {
  A: '企业官方公开数据',
  B: '政府及监管部门公开数据',
  C: '学术论文、专业文献及专利',
  D: '实地走访数据',
  E: '行业参考数据',
  F: '根据公开数据计算',
  G: '暂时无法获得',
};

/** Parse the labels from `project.json.data_policy` (e.g. "A 企业官方公开数据"). */
export function parseGradeMeta(dataPolicy: string[]): GradeMeta[] {
  const parsed = new Map<EvidenceGrade, string>();
  for (const line of dataPolicy) {
    const match = /^([A-G])\s+(.+)$/.exec(line.trim());
    if (match) parsed.set(match[1] as EvidenceGrade, match[2].trim());
  }
  return GRADE_ORDER.map((grade) => {
    const label = parsed.get(grade) ?? FALLBACK_LABELS[grade];
    return {
      grade,
      label,
      policy: `${grade} ${label}`,
      note: GRADE_USAGE_NOTES[grade],
      colorVar: `var(--grade-${grade.toLowerCase()})`,
    };
  });
}
