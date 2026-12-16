/**
 * Type definitions for the research data layer.
 *
 * The canonical data stays in ../data/*.json and is never modified by the
 * platform. Types here describe the fields that actually exist in that data
 * (verified in docs/platform-audit.md). Loose `JsonObject` sections are kept
 * intentionally permissive because the research documents contain deep,
 * heterogeneous nested structures.
 */

export type EvidenceGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type JsonObject = Record<string, any>;

export type ModuleId =
  | 'overview'
  | 'product'
  | 'process'
  | 'equipment'
  | 'quality'
  | 'data'
  | 'advantage'
  | 'sources';

export interface ModuleMeta {
  id: ModuleId;
  letter: string;
  label: string;
  short: string;
}

export interface Phase {
  num: number;
  name: string;
  status: string;
  summary: string;
}

export interface ProjectDoc {
  schema: string;
  title: string;
  kicker: string;
  subtitle: string;
  course: string;
  version: string;
  as_of: string;
  status: string;
  research_question: string;
  disclaimer: string;
  data_policy: string[];
  modules: ModuleMeta[];
  phases: Phase[];
  current_phase: number;
  accepted_through_phase: number;
  phase_gate: string;
  phase6_waived_by_user?: boolean;
  phase6_waiver_note?: string;
  phase7_public_data_only?: boolean;
  phase8_public_data_only?: boolean;
  project_completed?: boolean;
  project_completed_at?: string;
  human_review_completed_at?: string;
  human_review_by?: string;
  human_review_scope?: string;
  human_review_result?: string;
  human_checked_sources?: number;
  field_checked_sources?: number;
  human_review_note?: string;
  [key: string]: unknown;
}

export interface CompanyDoc {
  schema: string;
  identity: JsonObject;
  snapshot_2025: JsonObject;
  segments_2025: JsonObject[];
  employees: JsonObject;
  rd: JsonObject;
  manufacturing: JsonObject;
  base: JsonObject[];
  bases: JsonObject[];
  licenses: JsonObject[];
  quality_public_highlights: string[];
  timeline: JsonObject[];
  portfolio: JsonObject[];
  industry_position: JsonObject;
  main_competitors: string[];
  source_ids: string[];
  snapshot_2026_h1: JsonObject;
  segments_2026_h1: JsonObject[];
  main_competitors_note: string;
  latest_reported_data: string;
  stage2_note: string;
  stage2_verification: JsonObject;
  stage4_verification: JsonObject;
  stage5_verification: JsonObject;
  stage6_verification: JsonObject;
  [key: string]: unknown;
}

export interface Herb {
  name: string;
  latin: string;
  amount_g_per_batch: number;
  amount_per_tablet_0_8g_mg: number;
  traditional_role: string;
  composition_note: string;
  evidence: string[];
}

export interface QualityAttribute {
  attribute: string;
  type: string;
  control: string;
  process_link: string;
}

export interface ProductDoc {
  schema: string;
  as_of: string;
  stage: string;
  target: JsonObject;
  identity: JsonObject;
  product_family: JsonObject;
  formula: JsonObject & {
    herbs: Herb[];
    excipients: JsonObject[];
    excipients_by_version: JsonObject;
    source_ids: string[];
  };
  quality: JsonObject & {
    tests: string[];
    quality_attributes: QualityAttribute[];
    source_ids: string[];
  };
  pharmacology: JsonObject;
  stability: JsonObject;
  biopharmaceutics: JsonObject;
  market: JsonObject;
  competitor_reference: JsonObject;
  literature_and_patents: JsonObject;
  stage3: JsonObject;
  source_ids: string[];
  [key: string]: unknown;
}

export interface ProcessParameter {
  label: string;
  value: string;
  basis?: string;
}

export interface ProcessNode {
  id: string;
  order: number;
  name: string;
  short: string;
  group: string;
  status: string;
  purpose: string;
  inputs: string[];
  outputs: string[];
  equipment: string[];
  parameters: ProcessParameter[];
  cqa: string[];
  cpp: string[];
  qc: string[];
  evidence: string[];
  analysis: string;
  verification: string;
  gap: string;
  source_ids: string[];
}

export interface ProcessGroup {
  id: string;
  name: string;
  range: string;
}

export interface CrossCutting {
  name: string;
  scope: string;
  evidence: string[];
  verification: string;
  source_ids: string[];
}

export interface ProcessDoc {
  schema?: string;
  product: string;
  route_basis: string;
  route_status: string;
  route_note: string;
  groups: ProcessGroup[];
  nodes: ProcessNode[];
  cross_cutting: CrossCutting[];
  source_ids: string[];
  as_of: string;
  stage: string;
  stage4?: JsonObject;
  [key: string]: unknown;
}

export interface ConfirmedEquipment {
  id: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  location: string;
  status: string;
  function: string;
  public_evidence: string;
  source_ids: string[];
  icon: string;
  line_note: string;
}

export interface ReferenceEquipment {
  id: string;
  name: string;
  brand: string;
  model: string;
  spec: string;
  relevance: string;
  source_ids: string[];
  icon: string;
}

export interface CapacityRow {
  line: string;
  product: string;
  capacity: string;
  source: string;
}

export interface LineMappingRow {
  approval_number: string;
  spec: string;
  '2019_gmp_line': string;
  '2026_filing': string;
  third_party_summary: string;
  note: string;
}

export interface EquipmentDoc {
  schema?: string;
  disclaimer: string;
  facility: JsonObject;
  confirmed_equipment: ConfirmedEquipment[];
  reference_equipment: ReferenceEquipment[];
  capacity_2019: {
    disclosure_date: string;
    note: string;
    rows: CapacityRow[];
    calculation_warning: string;
  };
  digital: JsonObject;
  source_ids: string[];
  as_of: string;
  stage: string;
  product_scope: string;
  confirmed_equipment_note: string;
  reference_equipment_note: string;
  capacity_2026_eia: JsonObject;
  line_mapping_2026: {
    source: string[];
    rows: LineMappingRow[];
    workshop_number_note: string;
    capacity_warning: string;
  };
  stage4?: JsonObject;
  [key: string]: unknown;
}

export interface QualityRegulation {
  id: string;
  name: string;
  relevance: string;
  status: string;
}

export interface QualityElement {
  element: string;
  normative_requirement: string;
  public_evidence: string;
  status: string;
  gap: string;
  field_question: string;
  source_ids: string[];
}

export interface RiskChainItem {
  process: string;
  risk: string;
  quality_effect: string;
  control: string;
  evidence: string[];
}

export interface InspectionRecord {
  date: string;
  type: string;
  scope: string;
  result: string;
  limitation: string;
  source: string;
}

export interface QualityDoc {
  schema?: string;
  framing: string;
  regulations: QualityRegulation[];
  company_quality_system: JsonObject;
  inspection_history: InspectionRecord[];
  element_matrix: QualityElement[];
  risk_chain: RiskChainItem[];
  new_regulation_implications: JsonObject;
  evidence_summary: JsonObject;
  as_of: string;
  stage: string;
  negative_searches: JsonObject[];
  regulatory_filings: JsonObject[];
  current_license: JsonObject;
  inspection_status_summary: JsonObject;
  c_line_status: JsonObject;
  product_quality_standards: JsonObject;
  stage5?: JsonObject;
  source_ids: string[];
  stage6_public_recheck?: JsonObject;
  [key: string]: unknown;
}

export interface MarketProductRow {
  name: string;
  unit: string;
  production: number;
  sales: number;
  inventory: number;
  production_yoy: number;
  sales_yoy: number;
  inventory_yoy: number;
}

export interface MarketDoc {
  schema?: string;
  industry_context: JsonObject;
  financial_trend: { year: number; revenue: number; net_profit: number; note?: string }[];
  segment_2025: { name: string; revenue_yi: number; yoy_pct: number; gross_margin_pct: number }[];
  products_2025: MarketProductRow[];
  product_production_2025: JsonObject;
  rd: JsonObject;
  peer_comparison: { basis: string; rows: JsonObject[] };
  market_position: JsonObject;
  competitive_analysis: JsonObject;
  swot: JsonObject;
  source_ids: string[];
  financial_trend_h1_2026: JsonObject;
  segment_2026_h1: JsonObject[];
  capacity_2026_eia: JsonObject;
  procurement_2026: JsonObject;
  swot_note: string;
  stage2_note: string;
  competitor_approvals: JsonObject[];
  competitor_approvals_note: string;
  [key: string]: unknown;
}

export interface AdvantageItem {
  id: string;
  name: string;
  strength: string;
  strength_class: string;
  judgment: string;
  chain: { company: string; technical: string; data: string; judgment: string };
  caveat: string;
  source_ids: string[];
  score: number;
  score_confidence: string;
  score_basis: string;
  stage6_limitation?: string;
}

export interface AdvantagesDoc {
  schema?: string;
  method: string;
  overall: string;
  items: AdvantageItem[];
  risks: { name: string; description: string; source_ids: string[] }[];
  source_ids: string[];
  scoring: {
    scale: string;
    criteria: Record<string, string>;
    overall_score: number;
    overall_confidence: string;
    method: string;
    limitations: string[];
    source_ids: string[];
  };
  stage6_waiver: JsonObject;
  [key: string]: unknown;
}

export interface SourceRecord {
  id: string;
  title: string;
  publisher: string;
  type: EvidenceGrade;
  type_label: string;
  url: string;
  published: string;
  period: string;
  accessed: string;
  key_statement: string;
  credibility: string;
  local_file: string;
  desk_checked: boolean;
  human_checked: boolean;
  field_checked: boolean;
  verification_note: string;
}

export interface HumanReview {
  completed_at: string;
  reviewer: string;
  scope: string;
  result: string;
  sources_human_checked: number;
  sources_field_checked: number;
  note: string;
}

export interface SourcesDoc {
  schema?: string;
  compiled_at: string;
  note: string;
  sources: SourceRecord[];
  gaps: string[];
  phase2?: JsonObject;
  phase3?: JsonObject;
  phase4?: JsonObject;
  phase5?: JsonObject;
  phase6?: JsonObject;
  phase7?: JsonObject;
  human_review?: HumanReview;
  [key: string]: unknown;
}

export interface VisitDoc {
  schema?: string;
  status: string;
  status_label: string;
  status_note: string;
  objective: string;
  preconditions: string[];
  schedule: JsonObject[];
  interview_sections: JsonObject[];
  observation_checklist: string[];
  record_fields: string[];
  reconciliation_template: JsonObject[];
  stage6?: JsonObject;
  source_ids: string[];
  [key: string]: unknown;
}

export interface DataManifest {
  generated_at: string;
  data_as_of: string;
  source_count: number;
  data_file_count: number;
  files: Record<string, { sha256: string; bytes: number; same_as_source: boolean }>;
  evidence: Record<string, { local_file: string; url: string; exists: boolean; bytes: number }>;
  note: string;
}

export interface ResearchData {
  project: ProjectDoc;
  company: CompanyDoc;
  product: ProductDoc;
  process: ProcessDoc;
  equipment: EquipmentDoc;
  quality: QualityDoc;
  market: MarketDoc;
  advantages: AdvantagesDoc;
  visit: VisitDoc;
  sources: SourcesDoc;
  manifest: DataManifest;
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  message: string;
}
