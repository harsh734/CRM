export type AppRole = "super_admin" | "admin" | "sales_user" | "viewer";
export type LeadScope = "all" | "domestic" | "standard" | "indiamart" | "export";

export type LeadStatus =
  | "New"
  | "Assigned"
  | "Contacted"
  | "Requirement Confirmed"
  | "Quotation Sent"
  | "Follow-up"
  | "Won"
  | "Lost"
  | "Closed";

export type LeadPriority = "Hot" | "Warm" | "Cold";
export type ApplicationSegment =
  | "Healthcare"
  | "Hospitality"
  | "Education"
  | "Commercial Office"
  | "Retail"
  | "Residential"
  | "Industrial"
  | "Sports"
  | "Public Infrastructure"
  | "Other";
export type NegotiationStatus =
  | "Not Started"
  | "Under Discussion"
  | "Revision Requested"
  | "Commercially Accepted"
  | "On Hold";
export type ExportSubSource =
  | "Website"
  | "Email"
  | "Exhibition"
  | "Distributor"
  | "Referral"
  | "Direct"
  | "Other";

export type ExportSampleStatus = "Not Required" | "Requested" | "Prepared" | "Sent" | "Approved";

export interface AppUserRecord {
  id: string;
  full_name: string;
  email: string;
  role: AppRole;
  lead_scope: LeadScope;
  can_import_indiamart: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
  leadScope: LeadScope;
  canImportIndiaMart: boolean;
  isActive: boolean;
}

export interface LeadRecord {
  id: string;
  lead_id: string;
  date_received: string;
  source: string;
  customer_name: string | null;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  application_segment: ApplicationSegment | null;
  product_interest: string | null;
  requirement: string | null;
  assigned_to: string | null;
  assigned_person_name: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  last_followup_date: string | null;
  next_followup_date: string | null;
  notes: string | null;
  export_sub_source: ExportSubSource | null;
  export_sub_source_other: string | null;
  country: string | null;
  country_code: string | null;
  region: string | null;
  region_code: string | null;
  city: string | null;
  quantity: string | null;
  quantity_unit: string | null;
  quotation_sent: boolean;
  currency: string | null;
  estimated_value: number | null;
  pricing_basis: string | null;
  quoted_rate: string | null;
  quotation_shared_by: string | null;
  quotation_revision: string | null;
  negotiation_status: NegotiationStatus | null;
  competitor_reference: string | null;
  destination_port: string | null;
  incoterm: string | null;
  sample_status: ExportSampleStatus | null;
  quotation_number: string | null;
  quotation_date: string | null;
  payment_terms: string | null;
  expected_closing_date: string | null;
  expected_dispatch_date: string | null;
  outcome_reason: string | null;
  commercial_notes: string | null;
  is_favorite: boolean;
  favorited_at: string | null;
  favorited_by: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type LeadWithAssignee = LeadRecord;

export interface AuditLogRecord {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface ImportBatchRecord {
  id: string;
  imported_by: string | null;
  file_name: string;
  total_rows: number;
  imported_rows: number;
  duplicate_rows: number;
  failed_rows: number;
  created_at: string;
  summary: Record<string, unknown> | null;
}

export interface LeadInput {
  lead_id?: string | null;
  date_received: string;
  source: string;
  customer_name: string | null;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  application_segment: ApplicationSegment | null;
  product_interest: string | null;
  requirement: string | null;
  assigned_to: string | null;
  assigned_person_name: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  last_followup_date: string | null;
  next_followup_date: string | null;
  notes: string | null;
  export_sub_source: ExportSubSource | null;
  export_sub_source_other: string | null;
  country: string | null;
  country_code?: string | null;
  region: string | null;
  region_code?: string | null;
  city?: string | null;
  quantity: string | null;
  quantity_unit: string | null;
  quotation_sent: boolean;
  currency: string | null;
  estimated_value: number | null;
  pricing_basis: string | null;
  quoted_rate: string | null;
  quotation_shared_by: string | null;
  quotation_revision: string | null;
  negotiation_status: NegotiationStatus | null;
  competitor_reference: string | null;
  destination_port: string | null;
  incoterm: string | null;
  sample_status: ExportSampleStatus | null;
  quotation_number: string | null;
  quotation_date: string | null;
  payment_terms: string | null;
  expected_closing_date: string | null;
  expected_dispatch_date: string | null;
  outcome_reason: string | null;
  commercial_notes: string | null;
}

export interface LeadImportRow extends Omit<LeadInput, "assigned_to" | "assigned_person_name"> {
  assigned_to_label: string | null;
}

export interface ImportPreviewRow {
  rowNumber: number;
  state: "ready" | "duplicate" | "invalid";
  errors: string[];
  duplicateReasons: string[];
  data: LeadImportRow;
}

export interface ImportPreviewResult {
  fileName: string;
  importDestination: ImportDestination;
  totalRows: number;
  importedCandidates: number;
  duplicateRows: number;
  failedRows: number;
  mappedColumns: Partial<Record<LeadFieldKey, string>>;
  previewRows: ImportPreviewRow[];
  normalizedRows: LeadImportRow[];
}

export type ImportDestination = "standard" | "indiamart" | "export";

export interface ImportCommitResult {
  totalRows: number;
  importedRows: number;
  duplicateRows: number;
  failedRows: number;
}

export interface ActionState {
  success?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export type LeadFieldKey =
  | "lead_id"
  | "date_received"
  | "source"
  | "customer_name"
  | "company_name"
  | "email"
  | "phone"
  | "location"
  | "application_segment"
  | "product_interest"
  | "requirement"
  | "assigned_to"
  | "status"
  | "priority"
  | "last_followup_date"
  | "next_followup_date"
  | "notes"
  | "export_sub_source"
  | "export_sub_source_other"
  | "country"
  | "region"
  | "quantity"
  | "quantity_unit"
  | "quotation_sent"
  | "currency"
  | "estimated_value"
  | "pricing_basis"
  | "quoted_rate"
  | "quotation_shared_by"
  | "quotation_revision"
  | "negotiation_status"
  | "competitor_reference"
  | "destination_port"
  | "incoterm"
  | "sample_status"
  | "quotation_number"
  | "quotation_date"
  | "payment_terms"
  | "expected_closing_date"
  | "expected_dispatch_date"
  | "outcome_reason"
  | "commercial_notes";

export interface DashboardSnapshot {
  totalLeads: number;
  todayLeads: number;
  sourceWise: Array<{ label: string; value: number }>;
  statusWise: Array<{ label: string; value: number }>;
  applicationWise: Array<{ label: string; value: number }>;
  negotiationWise: Array<{ label: string; value: number }>;
  assignedLeads: number;
  pendingFollowUps: number;
  hotLeads: number;
  quotationSentLeads: number;
  activeNegotiations: number;
  recentLeads: LeadWithAssignee[];
}

export interface AiDashboardAction {
  leadId: string;
  title: string;
  reason: string;
  nextStep: string;
}

export interface AiDashboardInsight {
  overview: string;
  immediateActions: AiDashboardAction[];
  pipelineRisks: string[];
  adminRecommendations: string[];
}

export interface AiLeadInsight {
  summary: string;
  nextAction: string;
  attentionLevel: "High" | "Medium" | "Low";
  conversionSignal: "Likely" | "Possible" | "At Risk" | "Dormant";
  missingInformation: string[];
  commercialObservation: string;
}

export interface AiCopilotLeadReference {
  leadId: string;
  company: string;
  status: string;
  priority: string;
  assignedPerson: string;
  nextFollowUp: string;
  whyItMatters: string;
}

export interface AiCopilotReply {
  answer: string;
  highlights: string[];
  leadReferences: AiCopilotLeadReference[];
  suggestedPrompts: string[];
}
