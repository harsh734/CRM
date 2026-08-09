"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  APPLICATION_SEGMENTS,
  DEFAULT_LEAD_PRIORITY,
  DEFAULT_LEAD_STATUS,
  EXPORT_LEAD_SOURCE,
  EXPORT_SUB_SOURCES,
  LEAD_SAMPLE_STATUSES,
  LEAD_PRIORITIES,
  LEAD_STATUSES,
  QUOTATION_NEGOTIATION_STATUSES,
  normalizeLeadSource,
} from "@/lib/constants";
import { createAuditLog } from "@/lib/audit";
import { assertRole, requireUser } from "@/lib/auth";
import { isQuotationSentStatus } from "@/lib/commercial-tracking";
import { getLeadByCode } from "@/lib/data";
import { resolveGeography } from "@/lib/geography";
import { getSupabaseAdminClient } from "@/lib/supabase";
import type { ActionState, LeadInput, LeadRecord } from "@/lib/types";
import { generateLeadCode, normalizeEmail, normalizePhone, parseDateValue, todayIsoDate } from "@/lib/utils";

const createLeadSchema = z.object({
  date_received: z.string().min(1),
  source: z.string().min(1, "Source is required."),
  customer_name: z.string().optional(),
  company_name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  application_segment: z.enum(APPLICATION_SEGMENTS).optional(),
  country_code: z.string().trim().length(2, "Country is required."),
  region_code: z.string().optional(),
  city: z.string().trim().min(1, "City is required."),
  city_is_custom: z.enum(["true", "false"]).default("false"),
  product_interest: z.string().optional(),
  requirement: z.string().optional(),
  status: z.enum(LEAD_STATUSES),
  priority: z.enum(LEAD_PRIORITIES),
  next_followup_date: z.string().optional(),
  notes: z.string().optional(),
  assigned_person_name: z.string().optional(),
  export_sub_source: z.enum(EXPORT_SUB_SOURCES).optional(),
  export_sub_source_other: z.string().optional(),
  quantity: z.string().optional(),
  quantity_unit: z.string().optional(),
  quotation_sent: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  currency: z.string().optional(),
  estimated_value: z.string().optional(),
  pricing_basis: z.string().optional(),
  quoted_rate: z.string().optional(),
  quotation_shared_by: z.string().optional(),
  quotation_revision: z.string().optional(),
  negotiation_status: z.enum(QUOTATION_NEGOTIATION_STATUSES).optional(),
  competitor_reference: z.string().optional(),
  destination_port: z.string().optional(),
  incoterm: z.string().optional(),
  sample_status: z.enum(LEAD_SAMPLE_STATUSES).optional(),
  quotation_number: z.string().optional(),
  quotation_date: z.string().optional(),
  payment_terms: z.string().optional(),
  expected_closing_date: z.string().optional(),
  expected_dispatch_date: z.string().optional(),
  outcome_reason: z.string().optional(),
  commercial_notes: z.string().optional(),
});

const updateLeadSchema = z.object({
  leadCode: z.string().min(1),
  status: z.enum(LEAD_STATUSES),
  priority: z.enum(LEAD_PRIORITIES),
  last_followup_date: z.string().optional(),
  next_followup_date: z.string().optional(),
  notes: z.string().optional(),
  location: z.string().optional(),
  application_segment: z.enum(APPLICATION_SEGMENTS).optional(),
  country_code: z.string().optional(),
  region_code: z.string().optional(),
  city: z.string().optional(),
  city_is_custom: z.enum(["true", "false"]).default("false"),
  geography_touched: z.enum(["true", "false"]).default("false"),
  commercial_tracking_visible: z.enum(["true", "false"]).default("false"),
  export_sub_source: z.enum(EXPORT_SUB_SOURCES).optional(),
  export_sub_source_other: z.string().optional(),
  quantity: z.string().optional(),
  quantity_unit: z.string().optional(),
  quotation_sent: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  currency: z.string().optional(),
  estimated_value: z.string().optional(),
  pricing_basis: z.string().optional(),
  quoted_rate: z.string().optional(),
  quotation_shared_by: z.string().optional(),
  quotation_revision: z.string().optional(),
  negotiation_status: z.enum(QUOTATION_NEGOTIATION_STATUSES).optional(),
  competitor_reference: z.string().optional(),
  destination_port: z.string().optional(),
  incoterm: z.string().optional(),
  sample_status: z.enum(LEAD_SAMPLE_STATUSES).optional(),
  quotation_number: z.string().optional(),
  quotation_date: z.string().optional(),
  payment_terms: z.string().optional(),
  expected_closing_date: z.string().optional(),
  expected_dispatch_date: z.string().optional(),
  outcome_reason: z.string().optional(),
  commercial_notes: z.string().optional(),
});

const favoriteLeadSchema = z.object({
  leadCode: z.string().min(1),
  favorite: z.enum(["true", "false"]).transform((value) => value === "true"),
});

async function buildLeadInput(values: z.infer<typeof createLeadSchema>): Promise<LeadInput> {
  const source = normalizeLeadSource(values.source);
  const isExportLead = source === EXPORT_LEAD_SOURCE;
  const geography = await resolveGeography({
    city: values.city,
    cityIsCustom: values.city_is_custom === "true",
    countryCode: values.country_code,
    regionCode: values.region_code,
  });

  return {
    date_received: parseDateValue(values.date_received) ?? todayIsoDate(),
    source,
    customer_name: values.customer_name?.trim() || null,
    company_name: values.company_name?.trim() || null,
    email: normalizeEmail(values.email),
    phone: normalizePhone(values.phone),
    location: values.location?.trim() || null,
    application_segment: values.application_segment ?? null,
    product_interest: values.product_interest?.trim() || null,
    requirement: values.requirement?.trim() || null,
    assigned_to: null,
    assigned_person_name: values.assigned_person_name?.trim() || null,
    status: values.status || DEFAULT_LEAD_STATUS,
    priority: values.priority || DEFAULT_LEAD_PRIORITY,
    last_followup_date: null,
    next_followup_date: parseDateValue(values.next_followup_date),
    notes: values.notes?.trim() || null,
    export_sub_source: isExportLead ? values.export_sub_source ?? null : null,
    export_sub_source_other:
      isExportLead && values.export_sub_source === "Other"
        ? values.export_sub_source_other?.trim() || null
        : null,
    country: geography.country,
    country_code: geography.countryCode,
    region: geography.region,
    region_code: geography.regionCode,
    city: geography.city,
    quantity: isExportLead ? values.quantity?.trim() || null : null,
    quantity_unit: isExportLead ? values.quantity_unit?.trim() || null : null,
    quotation_sent: isQuotationSentStatus(values.status) ? true : values.quotation_sent,
    currency: values.currency?.trim().toUpperCase() || null,
    estimated_value: parseOptionalNumber(values.estimated_value),
    pricing_basis: values.pricing_basis?.trim() || null,
    quoted_rate: values.quoted_rate?.trim() || null,
    quotation_shared_by: values.quotation_shared_by?.trim() || null,
    quotation_revision: values.quotation_revision?.trim() || null,
    negotiation_status: values.negotiation_status ?? null,
    competitor_reference: values.competitor_reference?.trim() || null,
    destination_port: isExportLead ? values.destination_port?.trim() || null : null,
    incoterm: isExportLead ? values.incoterm?.trim().toUpperCase() || null : null,
    sample_status: values.sample_status ?? null,
    quotation_number: values.quotation_number?.trim() || null,
    quotation_date: parseDateValue(values.quotation_date),
    payment_terms: values.payment_terms?.trim() || null,
    expected_closing_date: parseDateValue(values.expected_closing_date),
    expected_dispatch_date: parseDateValue(values.expected_dispatch_date),
    outcome_reason: values.outcome_reason?.trim() || null,
    commercial_notes: values.commercial_notes?.trim() || null,
  };
}

function parseOptionalNumber(value: string | null | undefined) {
  const normalized = value?.trim().replace(/,/g, "") ?? "";
  if (!normalized) return null;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function createLeadAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireUser();
  const parsed = createLeadSchema.safeParse({
    date_received: formData.get("date_received"),
    source: formData.get("source"),
    customer_name: formData.get("customer_name"),
    company_name: formData.get("company_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    location: formData.get("location"),
    application_segment: formData.get("application_segment") || undefined,
    country_code: formData.get("country_code"),
    region_code: formData.get("region_code") || undefined,
    city: formData.get("city"),
    city_is_custom: formData.get("city_is_custom") || "false",
    product_interest: formData.get("product_interest"),
    requirement: formData.get("requirement"),
    status: formData.get("status") || DEFAULT_LEAD_STATUS,
    priority: formData.get("priority") || DEFAULT_LEAD_PRIORITY,
    next_followup_date: formData.get("next_followup_date"),
    notes: formData.get("notes"),
    assigned_person_name: formData.get("assigned_person_name"),
    export_sub_source: formData.get("export_sub_source") || undefined,
    export_sub_source_other: formData.get("export_sub_source_other") || undefined,
    quantity: formData.get("quantity") || undefined,
    quantity_unit: formData.get("quantity_unit") || undefined,
    quotation_sent: formData.get("quotation_sent") || "false",
    currency: formData.get("currency") || undefined,
    estimated_value: formData.get("estimated_value") || undefined,
    pricing_basis: formData.get("pricing_basis") || undefined,
    quoted_rate: formData.get("quoted_rate") || undefined,
    quotation_shared_by: formData.get("quotation_shared_by") || undefined,
    quotation_revision: formData.get("quotation_revision") || undefined,
    negotiation_status: formData.get("negotiation_status") || undefined,
    competitor_reference: formData.get("competitor_reference") || undefined,
    destination_port: formData.get("destination_port") || undefined,
    incoterm: formData.get("incoterm") || undefined,
    sample_status: formData.get("sample_status") || undefined,
    quotation_number: formData.get("quotation_number") || undefined,
    quotation_date: formData.get("quotation_date") || undefined,
    payment_terms: formData.get("payment_terms") || undefined,
    expected_closing_date: formData.get("expected_closing_date") || undefined,
    expected_dispatch_date: formData.get("expected_dispatch_date") || undefined,
    outcome_reason: formData.get("outcome_reason") || undefined,
    commercial_notes: formData.get("commercial_notes") || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Please review the lead details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let leadInput: LeadInput;
  try {
    leadInput = await buildLeadInput(parsed.data);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Please review the geographic details.",
    };
  }
  const canCreateAnyLead = actor.role === "super_admin" || actor.role === "admin";
  const canCreateExportLead =
    actor.role === "sales_user" &&
    actor.leadScope === "export" &&
    leadInput.source === EXPORT_LEAD_SOURCE;

  if (!canCreateAnyLead && !canCreateExportLead) {
    return { error: "You do not have permission to create this lead." };
  }

  if (canCreateExportLead) {
    leadInput.source = EXPORT_LEAD_SOURCE;
    leadInput.assigned_person_name = actor.fullName;
    leadInput.status = DEFAULT_LEAD_STATUS;
    leadInput.priority = DEFAULT_LEAD_PRIORITY;
  }

  leadInput.assigned_to = null;
  const admin = getSupabaseAdminClient();
  const leadCode = generateLeadCode();
  const { error } = await admin.from("lead_master").insert({
    ...leadInput,
    lead_id: leadCode,
    created_by: actor.id,
    updated_by: actor.id,
  });

  if (error) {
    return { error: error.message };
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "lead_created",
    entityType: "lead",
    entityId: leadCode,
    details: {
      source: leadInput.source,
      assignedPersonName: leadInput.assigned_person_name,
    },
  });

  revalidatePath("/leads");
  revalidatePath("/dashloc");
  revalidatePath("/indiamart");
  revalidatePath("/export-leads");
  revalidatePath("/dashboard");
  return { success: "Lead created successfully." };
}

export async function updateLeadAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireUser();
  const parsed = updateLeadSchema.safeParse({
    leadCode: formData.get("leadCode"),
    status: formData.get("status"),
    priority: formData.get("priority"),
    last_followup_date: formData.get("last_followup_date"),
    next_followup_date: formData.get("next_followup_date"),
    notes: formData.get("notes"),
    location: formData.get("location") || undefined,
    application_segment: formData.get("application_segment") || undefined,
    country_code: formData.get("country_code") || undefined,
    region_code: formData.get("region_code") || undefined,
    city: formData.get("city") || undefined,
    city_is_custom: formData.get("city_is_custom") || "false",
    geography_touched: formData.get("geography_touched") || "false",
    commercial_tracking_visible: formData.get("commercial_tracking_visible") || "false",
    export_sub_source: formData.get("export_sub_source") || undefined,
    export_sub_source_other: formData.get("export_sub_source_other") || undefined,
    quantity: formData.get("quantity") || undefined,
    quantity_unit: formData.get("quantity_unit") || undefined,
    quotation_sent: formData.get("quotation_sent") || "false",
    currency: formData.get("currency") || undefined,
    estimated_value: formData.get("estimated_value") || undefined,
    pricing_basis: formData.get("pricing_basis") || undefined,
    quoted_rate: formData.get("quoted_rate") || undefined,
    quotation_shared_by: formData.get("quotation_shared_by") || undefined,
    quotation_revision: formData.get("quotation_revision") || undefined,
    negotiation_status: formData.get("negotiation_status") || undefined,
    competitor_reference: formData.get("competitor_reference") || undefined,
    destination_port: formData.get("destination_port") || undefined,
    incoterm: formData.get("incoterm") || undefined,
    sample_status: formData.get("sample_status") || undefined,
    quotation_number: formData.get("quotation_number") || undefined,
    quotation_date: formData.get("quotation_date") || undefined,
    payment_terms: formData.get("payment_terms") || undefined,
    expected_closing_date: formData.get("expected_closing_date") || undefined,
    expected_dispatch_date: formData.get("expected_dispatch_date") || undefined,
    outcome_reason: formData.get("outcome_reason") || undefined,
    commercial_notes: formData.get("commercial_notes") || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Please fix the lead update fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const currentLead = await getLeadByCode(actor, parsed.data.leadCode);
  if (!currentLead) {
    return { error: "Lead not found or not accessible." };
  }

  if (actor.role === "viewer") {
    return { error: "Viewers cannot update leads." };
  }

  if (
    actor.role === "sales_user" &&
    !isAssignedToSalesUser(currentLead.assigned_person_name, actor.fullName)
  ) {
    return { error: "Sales users can update only leads assigned to them." };
  }

  const admin = getSupabaseAdminClient();
  const normalizedLastFollowup = parseDateValue(parsed.data.last_followup_date) ?? null;
  const normalizedNextFollowup = parseDateValue(parsed.data.next_followup_date) ?? null;
  const normalizedNotes = parsed.data.notes?.trim() || null;
  const updatePayload: Record<string, unknown> = {
    status: parsed.data.status,
    priority: parsed.data.priority,
    last_followup_date: normalizedLastFollowup,
    next_followup_date: normalizedNextFollowup,
    notes: normalizedNotes,
    updated_by: actor.id,
  };

  const canEditCommercialFields =
    actor.role === "super_admin" ||
    actor.role === "admin" ||
    (actor.role === "sales_user" && actor.leadScope === "export");
  const canEditGeography =
    actor.role === "super_admin" ||
    actor.role === "admin" ||
    (actor.role === "sales_user" && actor.leadScope === "export");

  let geographyUpdated = false;
  if (canEditGeography && parsed.data.geography_touched === "true") {
    try {
      const geography = await resolveGeography({
        city: parsed.data.city ?? "",
        cityIsCustom: parsed.data.city_is_custom === "true",
        countryCode: parsed.data.country_code ?? "",
        regionCode: parsed.data.region_code,
      });
      updatePayload.country = geography.country;
      updatePayload.country_code = geography.countryCode;
      updatePayload.region = geography.region;
      updatePayload.region_code = geography.regionCode;
      updatePayload.city = geography.city;
      updatePayload.location = parsed.data.location?.trim() || null;
      geographyUpdated = true;
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Please review the geographic details.",
      };
    }
  }

  if (canEditCommercialFields) {
    if (parsed.data.commercial_tracking_visible === "true") {
      updatePayload.application_segment = parsed.data.application_segment ?? null;
      updatePayload.quotation_sent = isQuotationSentStatus(parsed.data.status) ? true : parsed.data.quotation_sent;
      updatePayload.currency = parsed.data.currency?.trim().toUpperCase() || null;
      updatePayload.estimated_value = parseOptionalNumber(parsed.data.estimated_value);
      updatePayload.pricing_basis = parsed.data.pricing_basis?.trim() || null;
      updatePayload.quoted_rate = parsed.data.quoted_rate?.trim() || null;
      updatePayload.quotation_shared_by = parsed.data.quotation_shared_by?.trim() || null;
      updatePayload.quotation_revision = parsed.data.quotation_revision?.trim() || null;
      updatePayload.negotiation_status = parsed.data.negotiation_status ?? null;
      updatePayload.competitor_reference = parsed.data.competitor_reference?.trim() || null;
      updatePayload.sample_status = parsed.data.sample_status ?? null;
      updatePayload.quotation_number = parsed.data.quotation_number?.trim() || null;
      updatePayload.quotation_date = parseDateValue(parsed.data.quotation_date);
      updatePayload.payment_terms = parsed.data.payment_terms?.trim() || null;
      updatePayload.expected_closing_date = parseDateValue(parsed.data.expected_closing_date);
      updatePayload.expected_dispatch_date = parseDateValue(parsed.data.expected_dispatch_date);
      updatePayload.outcome_reason = parsed.data.outcome_reason?.trim() || null;
      updatePayload.commercial_notes = parsed.data.commercial_notes?.trim() || null;
    }
  }

  if (
    canEditCommercialFields &&
    parsed.data.commercial_tracking_visible === "true" &&
    normalizeLeadSource(currentLead.source) === EXPORT_LEAD_SOURCE
  ) {
    updatePayload.export_sub_source = parsed.data.export_sub_source ?? null;
    updatePayload.export_sub_source_other =
      parsed.data.export_sub_source === "Other"
        ? parsed.data.export_sub_source_other?.trim() || null
        : null;
    updatePayload.quantity = parsed.data.quantity?.trim() || null;
    updatePayload.quantity_unit = parsed.data.quantity_unit?.trim() || null;
    updatePayload.destination_port = parsed.data.destination_port?.trim() || null;
    updatePayload.incoterm = parsed.data.incoterm?.trim().toUpperCase() || null;
  }

  const { error } = await admin
    .from("lead_master")
    .update(updatePayload)
    .eq("lead_id", parsed.data.leadCode);

  if (error) {
    return { error: error.message };
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "lead_updated",
    entityType: "lead",
    entityId: parsed.data.leadCode,
    details: {
      previousStatus: currentLead.status,
      nextStatus: parsed.data.status,
      previousPriority: currentLead.priority,
      nextPriority: parsed.data.priority,
      previousLastFollowupDate: currentLead.last_followup_date,
      nextLastFollowupDate: normalizedLastFollowup,
      previousNextFollowupDate: currentLead.next_followup_date,
      nextNextFollowupDate: normalizedNextFollowup,
      notesUpdated: currentLead.notes !== normalizedNotes,
      geographyUpdated,
    },
  });

  revalidatePath("/leads");
  revalidatePath("/dashloc");
  revalidatePath("/indiamart");
  revalidatePath("/export-leads");
  revalidatePath(`/leads/${parsed.data.leadCode}`);
  revalidatePath("/dashboard");
  return { success: "Lead updated successfully." };
}

export async function assignLeadAction(formData: FormData) {
  const actor = await assertRole(["super_admin", "admin"]);
  const leadCode = String(formData.get("leadCode") ?? "");
  const assignedPersonName = String(formData.get("assignedPersonName") ?? "").trim();

  if (!leadCode) {
    throw new Error("Lead code is required");
  }

  const admin = getSupabaseAdminClient();
  const { data } = await admin
    .from("lead_master")
    .select("*")
    .eq("lead_id", leadCode)
    .maybeSingle();

  const lead = data as LeadRecord | null;
  if (!lead) {
    throw new Error("Lead not found");
  }

  const { error } = await admin
    .from("lead_master")
    .update({
      assigned_to: null,
      assigned_person_name: assignedPersonName || null,
      status: assignedPersonName ? "Assigned" : lead.status,
      updated_by: actor.id,
    })
    .eq("lead_id", leadCode);

  if (error) {
    throw new Error(error.message);
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "lead_assigned",
    entityType: "lead",
    entityId: leadCode,
    details: {
      previousAssignedPersonName: lead.assigned_person_name,
      nextAssignedPersonName: assignedPersonName || null,
    },
  });

  revalidatePath("/leads");
  revalidatePath("/dashloc");
  revalidatePath("/indiamart");
  revalidatePath("/export-leads");
  revalidatePath(`/leads/${leadCode}`);
  revalidatePath("/dashboard");
}

export async function assignLeadStateAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  try {
    await assignLeadAction(formData);
    return { success: "Assigned person updated successfully." };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unable to update assigned person.",
    };
  }
}

export async function toggleLeadFavoriteAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  try {
    const actor = await assertRole(["super_admin"]);
    const parsed = favoriteLeadSchema.safeParse({
      leadCode: formData.get("leadCode"),
      favorite: formData.get("favorite"),
    });

    if (!parsed.success) {
      return { error: "Favorite request is invalid." };
    }

    const admin = getSupabaseAdminClient();
    const { data: lead, error: readError } = await admin
      .from("lead_master")
      .select("lead_id, source, assigned_person_name, is_favorite")
      .eq("lead_id", parsed.data.leadCode)
      .maybeSingle();

    if (readError || !lead) {
      return { error: "Lead not found." };
    }

    const { error: updateError } = await admin
      .from("lead_master")
      .update({
        is_favorite: parsed.data.favorite,
        favorited_at: parsed.data.favorite ? new Date().toISOString() : null,
        favorited_by: parsed.data.favorite ? actor.id : null,
        updated_by: actor.id,
      })
      .eq("lead_id", parsed.data.leadCode);

    if (updateError) {
      return { error: updateError.message };
    }

    await createAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: parsed.data.favorite ? "lead_favorited" : "lead_unfavorited",
      entityType: "lead",
      entityId: parsed.data.leadCode,
      details: {
        source: lead.source,
        assignedPersonName: lead.assigned_person_name,
        previousFavorite: lead.is_favorite,
        nextFavorite: parsed.data.favorite,
      },
    });

    revalidatePath("/leads");
    revalidatePath("/dashloc");
    revalidatePath("/indiamart");
    revalidatePath("/export-leads");
    revalidatePath(`/leads/${parsed.data.leadCode}`);
    revalidatePath("/dashboard");

    return {
      success: parsed.data.favorite ? "Lead added to Favorites." : "Lead removed from Favorites.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unable to update Favorites.",
    };
  }
}

function isAssignedToSalesUser(assignedPersonName: string | null, userFullName: string) {
  const assigned = assignedPersonName?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";
  const fullName = userFullName.trim().replace(/\s+/g, " ").toLowerCase();
  const firstName = fullName.split(" ")[0] ?? "";

  return Boolean(assigned) && (assigned === fullName || assigned === firstName);
}
