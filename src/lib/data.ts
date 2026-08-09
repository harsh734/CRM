import { getSupabaseAdminClient } from "@/lib/supabase";
import { isTerminalLeadStatus, normalizeLeadSource } from "@/lib/constants";
import {
  isSandboxMode,
  MOCK_AUDIT_LOGS,
  MOCK_IMPORT_BATCHES,
  MOCK_LEADS,
  MOCK_USERS,
} from "@/lib/sandbox";
import type {
  AppRole,
  AppUserRecord,
  AuditLogRecord,
  AuthenticatedUser,
  DashboardSnapshot,
  ImportBatchRecord,
  LeadRecord,
  LeadWithAssignee,
} from "@/lib/types";
import {
  normalizeCompany,
  normalizeEmail,
  normalizePhone,
  normalizeText,
  todayIsoDate,
} from "@/lib/utils";

interface LeadFilters {
  excludeSources?: string[];
  query?: string;
  status?: string;
  priority?: string;
  source?: string;
}

async function listUsers(includeInactive = true) {
  if (isSandboxMode()) {
    return MOCK_USERS.filter((user) => includeInactive || user.is_active);
  }

  const supabase = getSupabaseAdminClient();
  let query = supabase.from("app_users").select("*").order("full_name");

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load users", error);
    return [];
  }

  return (data ?? []) as AppUserRecord[];
}

export async function getUsersForManagement() {
  return listUsers(true);
}

export async function getVisibleLeads(user: AuthenticatedUser, filters: LeadFilters = {}) {
  if (isSandboxMode()) {
    return filterMockLeads(user, filters);
  }

  const supabase = getSupabaseAdminClient();
  let query = supabase
    .from("lead_master")
    .select("*");

  if (user.leadScope === "export") {
    query = query.eq("source", "Export");
  } else if (user.leadScope === "domestic") {
    query = query.neq("source", "Export");
  } else if (user.leadScope === "indiamart") {
    query = query.eq("source", "IndiaMART");
  } else if (user.leadScope === "standard") {
    query = query.neq("source", "IndiaMART").neq("source", "Export");
  }

  if (filters.source && !leadScopeAllowsSource(user.leadScope, filters.source)) {
    return [];
  }

  if (filters.source) {
    query = query.eq("source", normalizeLeadSource(filters.source));
  }

  for (const source of filters.excludeSources ?? []) {
    query = query.neq("source", normalizeLeadSource(source));
  }

  query = query
    .order("date_received", { ascending: false })
    .order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load leads", error);
    return [];
  }

  let leads = ((data ?? []) as LeadRecord[]) as LeadWithAssignee[];

  const queryText = normalizeText(filters.query).toLowerCase();
  if (queryText) {
    leads = leads.filter((lead) =>
      [
        lead.lead_id,
        lead.source,
        lead.customer_name,
        lead.company_name,
        lead.email,
        lead.phone,
        lead.product_interest,
        lead.requirement,
        lead.assigned_person_name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(queryText)),
    );
  }

  if (filters.status) {
    leads = leads.filter((lead) => lead.status === filters.status);
  }

  if (filters.priority) {
    leads = leads.filter((lead) => lead.priority === filters.priority);
  }

  if (filters.source) {
    const targetSource = normalizeLeadSource(filters.source);
    leads = leads.filter((lead) => normalizeLeadSource(lead.source) === targetSource);
  }

  if (filters.excludeSources?.length) {
    const excludedSources = new Set(filters.excludeSources.map((source) => normalizeLeadSource(source)));
    leads = leads.filter((lead) => !excludedSources.has(normalizeLeadSource(lead.source)));
  }

  return leads;
}

export async function getLeadByCode(user: AuthenticatedUser, leadCode: string) {
  if (isSandboxMode()) {
    const lead = MOCK_LEADS.find((item) => item.lead_id === leadCode) ?? null;
    return lead && leadScopeAllowsSource(user.leadScope, lead.source) ? lead : null;
  }

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("lead_master")
    .select("*")
    .eq("lead_id", leadCode)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const lead = data as LeadWithAssignee;
  return leadScopeAllowsSource(user.leadScope, lead.source) ? lead : null;
}

export function leadScopeAllowsSource(scope: AuthenticatedUser["leadScope"], source: string) {
  const normalizedSource = normalizeLeadSource(source);

  if (scope === "all") return true;
  if (scope === "domestic") return normalizedSource !== "Export";
  if (scope === "export") return normalizedSource === "Export";
  if (scope === "indiamart") return normalizedSource === "IndiaMART";
  return normalizedSource !== "IndiaMART" && normalizedSource !== "Export";
}

export async function getVisibleLeadSources(user: AuthenticatedUser) {
  const leads = await getVisibleLeads(user);
  return Array.from(new Set(leads.map((lead) => lead.source))).sort();
}

function buildCountSeries(values: string[]) {
  const counts = new Map<string, number>();
  values.forEach((value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value);
}

export async function getDashboardSnapshot(user: AuthenticatedUser): Promise<DashboardSnapshot> {
  const leads = await getVisibleLeads(user);
  const today = todayIsoDate();
  const activeNegotiationStatuses = new Set([
    "Under Discussion",
    "Revision Requested",
    "Commercially Accepted",
  ]);

  return {
    totalLeads: leads.length,
    todayLeads: leads.filter((lead) => lead.date_received === today).length,
    sourceWise: buildCountSeries(leads.map((lead) => lead.source)),
    statusWise: buildCountSeries(leads.map((lead) => lead.status)),
    applicationWise: buildCountSeries(
      leads.flatMap((lead) => (lead.application_segment ? [lead.application_segment] : [])),
    ),
    negotiationWise: buildCountSeries(
      leads.flatMap((lead) => (lead.negotiation_status ? [lead.negotiation_status] : [])),
    ),
    assignedLeads: leads.filter((lead) => Boolean(lead.assigned_person_name)).length,
    pendingFollowUps: leads.filter((lead) => {
      return (
        Boolean(lead.next_followup_date) &&
        lead.next_followup_date! <= today &&
        !isTerminalLeadStatus(lead.status)
      );
    }).length,
    hotLeads: leads.filter((lead) => lead.priority === "Hot").length,
    quotationSentLeads: leads.filter((lead) => lead.quotation_sent).length,
    activeNegotiations: leads.filter(
      (lead) => lead.negotiation_status && activeNegotiationStatuses.has(lead.negotiation_status),
    ).length,
    recentLeads: leads.slice(0, 6),
  };
}

export async function getRecentImportBatches(user: AuthenticatedUser) {
  if (isSandboxMode()) {
    return MOCK_IMPORT_BATCHES;
  }

  const supabase = getSupabaseAdminClient();
  let query = supabase
    .from("import_batches")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  if (user.canImportIndiaMart && user.role !== "super_admin" && user.role !== "admin") {
    query = query.eq("imported_by", user.id);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Failed to load import batches", error);
    return [];
  }

  return (data ?? []) as ImportBatchRecord[];
}

export async function getAuditLogs(limit = 30) {
  if (isSandboxMode()) {
    return MOCK_AUDIT_LOGS.slice(0, limit);
  }

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Failed to load audit logs", error);
    return [];
  }

  return (data ?? []) as AuditLogRecord[];
}

export async function findDuplicateLeadKeys() {
  if (isSandboxMode()) {
    return {
      emails: new Set(MOCK_LEADS.map((lead) => normalizeEmail(lead.email)).filter(Boolean) as string[]),
      phones: new Set(MOCK_LEADS.map((lead) => normalizePhone(lead.phone)).filter(Boolean) as string[]),
      companies: new Set(
        MOCK_LEADS.map((lead) => normalizeCompany(lead.company_name)).filter(Boolean) as string[],
      ),
    };
  }

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("lead_master")
    .select("email, phone, company_name");

  if (error) {
    console.error("Failed to read existing leads for duplicate checks", error);
    return {
      emails: new Set<string>(),
      phones: new Set<string>(),
      companies: new Set<string>(),
    };
  }

  return {
    emails: new Set((data ?? []).map((row) => normalizeEmail(row.email)).filter(Boolean) as string[]),
    phones: new Set((data ?? []).map((row) => normalizePhone(row.phone)).filter(Boolean) as string[]),
    companies: new Set(
      (data ?? [])
        .map((row) => normalizeCompany(row.company_name))
        .filter(Boolean) as string[],
    ),
  };
}

export function canManageUsers(role: AppRole) {
  return role === "super_admin";
}

function filterMockLeads(user: AuthenticatedUser, filters: LeadFilters) {
  let leads = MOCK_LEADS.filter((lead) => leadScopeAllowsSource(user.leadScope, lead.source));

  if (filters.source && !leadScopeAllowsSource(user.leadScope, filters.source)) {
    return [];
  }

  const queryText = normalizeText(filters.query).toLowerCase();
  if (queryText) {
    leads = leads.filter((lead) =>
      [
        lead.lead_id,
        lead.source,
        lead.customer_name,
        lead.company_name,
        lead.email,
        lead.phone,
        lead.product_interest,
        lead.requirement,
        lead.assigned_person_name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(queryText)),
    );
  }

  if (filters.status) {
    leads = leads.filter((lead) => lead.status === filters.status);
  }

  if (filters.priority) {
    leads = leads.filter((lead) => lead.priority === filters.priority);
  }

  if (filters.source) {
    const targetSource = normalizeLeadSource(filters.source);
    leads = leads.filter((lead) => normalizeLeadSource(lead.source) === targetSource);
  }

  if (filters.excludeSources?.length) {
    const excludedSources = new Set(
      filters.excludeSources.map((source) => normalizeLeadSource(source)),
    );
    leads = leads.filter((lead) => !excludedSources.has(normalizeLeadSource(lead.source)));
  }

  return [...leads].sort((left, right) => {
    const dateCompare = right.date_received.localeCompare(left.date_received);
    return dateCompare || right.created_at.localeCompare(left.created_at);
  });
}
