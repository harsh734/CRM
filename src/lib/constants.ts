import type {
  AppRole,
  ApplicationSegment,
  LeadFieldKey,
  LeadPriority,
  LeadScope,
  LeadStatus,
  NegotiationStatus,
} from "@/lib/types";

export const APP_NAME = "Responsive Industries Lead Management System";

export const APP_ROLES = [
  "super_admin",
  "admin",
  "sales_user",
  "viewer",
] as const satisfies ReadonlyArray<AppRole>;

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  sales_user: "Sales User",
  viewer: "Viewer",
};

export const LEAD_SCOPES = ["all", "domestic", "standard", "indiamart", "export"] as const satisfies ReadonlyArray<LeadScope>;
export const LEAD_SCOPE_LABELS: Record<LeadScope, string> = {
  all: "All Leads",
  domestic: "Domestic Sales (Leads + IndiaMART)",
  standard: "Standard Leads",
  indiamart: "IndiaMART Leads",
  export: "Export Leads",
};

export const LEAD_STATUSES = [
  "New",
  "Assigned",
  "Contacted",
  "Requirement Confirmed",
  "Quotation Sent",
  "Follow-up",
  "Won",
  "Lost",
  "Closed",
] as const satisfies ReadonlyArray<LeadStatus>;

export const TERMINAL_LEAD_STATUSES = ["Won", "Lost", "Closed"] as const satisfies ReadonlyArray<LeadStatus>;

export function isTerminalLeadStatus(status: LeadStatus) {
  return TERMINAL_LEAD_STATUSES.some((terminalStatus) => terminalStatus === status);
}

export const LEAD_PRIORITIES = ["Hot", "Warm", "Cold"] as const satisfies ReadonlyArray<LeadPriority>;
export const APPLICATION_SEGMENTS = [
  "Healthcare",
  "Hospitality",
  "Education",
  "Commercial Office",
  "Retail",
  "Residential",
  "Industrial",
  "Sports",
  "Public Infrastructure",
  "Other",
] as const satisfies ReadonlyArray<ApplicationSegment>;
export const QUOTATION_NEGOTIATION_STATUSES = [
  "Not Started",
  "Under Discussion",
  "Revision Requested",
  "Commercially Accepted",
  "On Hold",
] as const satisfies ReadonlyArray<NegotiationStatus>;
export const EXPORT_LEAD_SOURCE = "Export" as const;
export const DASHLOC_LEAD_SOURCE = "DashLoc" as const;
export const LEAD_REGISTER_SOURCES = ["Website CMS", "Sales Email", "Meta"] as const;
export const STANDARD_LEAD_SOURCES = ["Website CMS", "Sales Email", "DashLoc", "Meta"] as const;
export const LEAD_SOURCES = [...STANDARD_LEAD_SOURCES, "IndiaMART", EXPORT_LEAD_SOURCE] as const;
export const EXPORT_SUB_SOURCES = [
  "Website",
  "Email",
  "Exhibition",
  "Distributor",
  "Referral",
  "Direct",
  "Other",
] as const;
export const EXPORT_SAMPLE_STATUSES = [
  "Not Required",
  "Requested",
  "Prepared",
  "Sent",
  "Approved",
] as const;
export const LEAD_SAMPLE_STATUSES = EXPORT_SAMPLE_STATUSES;

export const DEFAULT_LEAD_STATUS: LeadStatus = "New";
export const DEFAULT_LEAD_PRIORITY: LeadPriority = "Warm";

export function normalizeLeadSource(source: string) {
  const normalized = source.trim();
  const comparable = normalized.toLowerCase();
  const compactComparable = comparable.replace(/[^a-z0-9]/g, "");

  if (!normalized) {
    return "";
  }

  if (compactComparable === "dashloc" || compactComparable === "dashlocleads") {
    return "DashLoc";
  }

  if (
    [
      "meta",
      "metalead",
      "metaleads",
      "metaads",
      "facebook",
      "facebooklead",
      "facebookleads",
      "instagram",
      "instagramlead",
      "instagramleads",
      "facebookinstagram",
      "fbig",
      "fb",
      "ig",
    ].includes(compactComparable)
  ) {
    return "Meta";
  }

  if (comparable === "sales email" || comparable === "email" || comparable.includes("email")) {
    return "Sales Email";
  }

  if (comparable === "website cms" || comparable === "cms" || comparable.includes("cms") || comparable.includes("website")) {
    return "Website CMS";
  }

  if (comparable === "indiamart" || comparable === "india mart" || comparable.includes("indiamart")) {
    return "IndiaMART";
  }

  if (
    comparable === "export" ||
    comparable === "export lead" ||
    comparable === "export leads" ||
    comparable === "international"
  ) {
    return EXPORT_LEAD_SOURCE;
  }

  return normalized;
}

export function isStandardLeadSource(source: string) {
  const normalized = normalizeLeadSource(source);
  return STANDARD_LEAD_SOURCES.some((standardSource) => standardSource === normalized);
}

export function getLeadSourceOptionLabel(source: string) {
  return normalizeLeadSource(source) === "Meta" ? "Meta (Facebook / Instagram)" : source;
}

export function getLeadSourceLabel(source: string) {
  const normalized = normalizeLeadSource(source);

  if (normalized === "Sales Email") return "Email";
  if (normalized === "Website CMS") return "CMS";
  if (normalized === "DashLoc") return "DashLoc";
  if (normalized === "Meta") return "Meta";
  if (normalized === "IndiaMART") return "IndiaMART";
  if (normalized === EXPORT_LEAD_SOURCE) return EXPORT_LEAD_SOURCE;
  return normalized;
}

export function getLeadSourceBadgeClass(source: string) {
  const normalized = normalizeLeadSource(source);

  if (normalized === "Sales Email") {
    return "inline-flex rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-indigo-800";
  }

  if (normalized === "Website CMS") {
    return "inline-flex rounded-full bg-pink-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-pink-800";
  }

  if (normalized === "DashLoc") {
    return "inline-flex rounded-full bg-cyan-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-cyan-800";
  }

  if (normalized === "Meta") {
    return "inline-flex rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-sky-800";
  }

  if (normalized === "IndiaMART") {
    return "inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-800";
  }

  if (normalized === EXPORT_LEAD_SOURCE) {
    return "inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-800";
  }

  return "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-700";
}

export const LEAD_IMPORT_ALIASES: Record<LeadFieldKey, string[]> = {
  lead_id: ["lead id", "leadid", "id", "reference", "lead code", "sr no", "serial no", "s no", "#"],
  date_received: ["date received", "received date", "created date", "date", "enquiry date", "inquiry date"],
  source: ["source", "lead source", "channel", "platform", "campaign", "origin"],
  customer_name: [
    "customer name",
    "customer",
    "contact name",
    "name",
    "client name",
    "name / company",
    "name/company",
    "customer / company",
  ],
  company_name: ["company name", "company", "organisation", "organization", "firm", "name / company", "name/company"],
  email: ["email", "email address", "mail", "customer email", "e mail"],
  phone: ["phone", "phone number", "mobile", "contact number", "telephone", "contact no", "contact"],
  location: ["location", "city", "state", "region", "address"],
  application_segment: ["application", "application segment", "industry", "sector", "project type", "use case"],
  product_interest: [
    "product interest",
    "product",
    "interest",
    "sku",
    "product category",
  ],
  requirement: [
    "requirement",
    "requirements",
    "enquiry",
    "message / enquiry",
    "message / enquiry summary",
    "enquiry summary",
    "inquiry",
    "details",
    "message",
    "description",
  ],
  assigned_to: ["assigned to", "assigned person", "owner", "assignee", "sales owner", "sales person"],
  status: ["status", "lead status", "stage"],
  priority: ["priority", "lead priority", "heat"],
  last_followup_date: ["last followup date", "last follow up", "last contact date", "previous follow up date"],
  next_followup_date: ["next followup date", "next follow up", "followup date", "follow-up date", "follow up date"],
  notes: ["notes", "remarks", "comments", "internal notes", "remarks / feedback"],
  export_sub_source: ["export sub source", "sub source", "sub-source", "enquiry channel", "export channel"],
  export_sub_source_other: ["other sub source", "other source", "sub source details"],
  country: ["country", "destination country", "market", "export country"],
  region: ["export region", "international region", "territory", "zone"],
  quantity: ["quantity", "required quantity", "qty", "volume"],
  quantity_unit: ["quantity unit", "unit", "uom", "unit of measure"],
  quotation_sent: ["quotation sent", "quote sent", "quotation shared", "quote shared", "quotation issued"],
  currency: ["currency", "quote currency"],
  estimated_value: ["estimated value", "enquiry value", "deal value", "quote value", "quoted value", "value", "amount"],
  pricing_basis: ["pricing basis", "pricing type", "price type", "price basis", "rate basis", "pricing given as"],
  quoted_rate: ["quoted rate", "rate quoted", "quote rate", "quoted price", "offer rate"],
  quotation_shared_by: ["quotation shared by", "quote shared by", "quotation owner", "quote owner", "shared by"],
  quotation_revision: ["quotation revision", "quote revision", "revision", "rev no", "revision no"],
  negotiation_status: ["negotiation status", "commercial status", "negotiation stage", "commercial stage"],
  competitor_reference: ["competitor reference", "competitor", "competition", "competing brand", "competitor quote"],
  destination_port: ["destination port", "port", "delivery port", "port of discharge"],
  incoterm: ["incoterm", "incoterms", "trade term", "delivery term"],
  sample_status: ["sample status", "sample", "sample stage"],
  quotation_number: ["quotation number", "quotation no", "quote number", "quote no"],
  quotation_date: ["quotation date", "quote date"],
  payment_terms: ["payment terms", "payment term"],
  expected_closing_date: ["expected closing date", "closing date", "expected close"],
  expected_dispatch_date: ["expected dispatch date", "dispatch date", "shipment date"],
  outcome_reason: ["outcome reason", "win reason", "loss reason", "closed reason", "reason won", "reason lost"],
  commercial_notes: ["commercial notes", "pricing notes", "quote notes", "commercial remarks"],
};

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/leads", label: "Leads" },
  { href: "/dashloc", label: "DashLoc" },
  { href: "/indiamart", label: "IndiaMART" },
  { href: "/export-leads", label: "Export Leads" },
  { href: "/won-leads", label: "Won Leads" },
  { href: "/imports", label: "Imports" },
  { href: "/users", label: "Users" },
];

export const HOT_PRIORITY_KEYWORDS = [
  "urgent",
  "asap",
  "immediately",
  "quotation",
  "quote",
  "rfq",
  "tender",
  "sample",
  "price",
];
