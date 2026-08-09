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
  isStandardLeadSource,
  normalizeLeadSource,
} from "@/lib/constants";
import { createAuditLog } from "@/lib/audit";
import { getCurrentUser, isIndiaMartOnlyImporter, userCanImport } from "@/lib/auth";
import { findDuplicateLeadKeys } from "@/lib/data";
import { getSupabaseAdminClient } from "@/lib/supabase";
import type { LeadImportRow, LeadInput } from "@/lib/types";
import { generateLeadCode, normalizeCompany, normalizeEmail, normalizePhone, normalizeText } from "@/lib/utils";

export const runtime = "nodejs";

const leadImportSchema = z.object({
  lead_id: z.string().nullable().optional(),
  date_received: z.string(),
  source: z.string(),
  customer_name: z.string().nullable(),
  company_name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  application_segment: z.enum(APPLICATION_SEGMENTS).nullable(),
  product_interest: z.string().nullable(),
  requirement: z.string().nullable(),
  assigned_to_label: z.string().nullable(),
  status: z.enum(LEAD_STATUSES).default(DEFAULT_LEAD_STATUS),
  priority: z.enum(LEAD_PRIORITIES).default(DEFAULT_LEAD_PRIORITY),
  last_followup_date: z.string().nullable(),
  next_followup_date: z.string().nullable(),
  notes: z.string().nullable(),
  export_sub_source: z.enum(EXPORT_SUB_SOURCES).nullable(),
  export_sub_source_other: z.string().nullable(),
  country: z.string().nullable(),
  region: z.string().nullable(),
  quantity: z.string().nullable(),
  quantity_unit: z.string().nullable(),
  quotation_sent: z.boolean(),
  currency: z.string().nullable(),
  estimated_value: z.number().nonnegative().nullable(),
  pricing_basis: z.string().nullable(),
  quoted_rate: z.string().nullable(),
  quotation_shared_by: z.string().nullable(),
  quotation_revision: z.string().nullable(),
  negotiation_status: z.enum(QUOTATION_NEGOTIATION_STATUSES).nullable(),
  competitor_reference: z.string().nullable(),
  destination_port: z.string().nullable(),
  incoterm: z.string().nullable(),
  sample_status: z.enum(LEAD_SAMPLE_STATUSES).nullable(),
  quotation_number: z.string().nullable(),
  quotation_date: z.string().nullable(),
  payment_terms: z.string().nullable(),
  expected_closing_date: z.string().nullable(),
  expected_dispatch_date: z.string().nullable(),
  outcome_reason: z.string().nullable(),
  commercial_notes: z.string().nullable(),
});

const payloadSchema = z.object({
  fileName: z.string().min(1),
  importDestination: z.enum(["standard", "indiamart", "export"]),
  rows: z.array(leadImportSchema).min(1),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!userCanImport(user)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = payloadSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Import payload is invalid." }, { status: 400 });
    }

    if (isIndiaMartOnlyImporter(user) && parsed.data.importDestination !== "indiamart") {
      return Response.json({ error: "This account can import IndiaMART leads only." }, { status: 403 });
    }

    const rows = parsed.data.rows as LeadImportRow[];
    const destination = isIndiaMartOnlyImporter(user) ? "indiamart" : parsed.data.importDestination;
    const existingMatches = await findDuplicateLeadKeys();

    const seenEmails = new Set<string>();
    const seenPhones = new Set<string>();
    const seenCompanies = new Set<string>();

    let importedRows = 0;
    let duplicateRows = 0;
    let failedRows = 0;

    const admin = getSupabaseAdminClient();

    for (const row of rows) {
      const email = normalizeEmail(row.email);
      const phone = normalizePhone(row.phone);
      const company = normalizeCompany(row.company_name);

      const enforcedSource =
        destination === "indiamart"
          ? "IndiaMART"
          : destination === "export"
            ? EXPORT_LEAD_SOURCE
            : normalizeLeadSource(row.source);

      if (
        !normalizeText(enforcedSource) ||
        (!row.customer_name && !row.company_name) ||
        (destination === "standard" && !isStandardLeadSource(enforcedSource))
      ) {
        failedRows += 1;
        continue;
      }

      if (
        (email && (existingMatches.emails.has(email) || seenEmails.has(email))) ||
        (phone && (existingMatches.phones.has(phone) || seenPhones.has(phone))) ||
        (company && (existingMatches.companies.has(company) || seenCompanies.has(company)))
      ) {
        duplicateRows += 1;
        if (email) seenEmails.add(email);
        if (phone) seenPhones.add(phone);
        if (company) seenCompanies.add(company);
        continue;
      }

      const assignedPersonName = normalizeText(row.assigned_to_label) || null;

      const leadInput: LeadInput = {
        lead_id: row.lead_id,
        date_received: row.date_received,
        source: enforcedSource,
        customer_name: row.customer_name,
        company_name: row.company_name,
        email,
        phone,
        location: row.location,
        application_segment: row.application_segment,
        product_interest: row.product_interest,
        requirement: row.requirement,
        assigned_to: null,
        assigned_person_name: assignedPersonName,
        status: row.status,
        priority: row.priority,
        last_followup_date: row.last_followup_date,
        next_followup_date: row.next_followup_date,
        notes: row.notes,
        export_sub_source: destination === "export" ? row.export_sub_source : null,
        export_sub_source_other: destination === "export" ? row.export_sub_source_other : null,
        country: destination === "export" ? row.country : null,
        region: destination === "export" ? row.region : null,
        quantity: destination === "export" ? row.quantity : null,
        quantity_unit: destination === "export" ? row.quantity_unit : null,
        quotation_sent: row.quotation_sent,
        currency: row.currency,
        estimated_value: row.estimated_value,
        pricing_basis: row.pricing_basis,
        quoted_rate: row.quoted_rate,
        quotation_shared_by: row.quotation_shared_by,
        quotation_revision: row.quotation_revision,
        negotiation_status: row.negotiation_status,
        competitor_reference: row.competitor_reference,
        destination_port: destination === "export" ? row.destination_port : null,
        incoterm: destination === "export" ? row.incoterm : null,
        sample_status: row.sample_status,
        quotation_number: row.quotation_number,
        quotation_date: row.quotation_date,
        payment_terms: row.payment_terms,
        expected_closing_date: row.expected_closing_date,
        expected_dispatch_date: row.expected_dispatch_date,
        outcome_reason: row.outcome_reason,
        commercial_notes: row.commercial_notes,
      };

      const { error } = await admin.from("lead_master").insert({
        ...leadInput,
        lead_id: row.lead_id || generateLeadCode(),
        created_by: user.id,
        updated_by: user.id,
      });

      if (error) {
        console.error("Import row insert failed", error);
        failedRows += 1;
        continue;
      }

      if (email) seenEmails.add(email);
      if (phone) seenPhones.add(phone);
      if (company) seenCompanies.add(company);
      importedRows += 1;
    }

    await admin.from("import_batches").insert({
      imported_by: user.id,
      file_name: parsed.data.fileName,
      total_rows: rows.length,
      imported_rows: importedRows,
      duplicate_rows: duplicateRows,
      failed_rows: failedRows,
      summary: {
        importDestination: destination,
        importedRows,
        duplicateRows,
        failedRows,
      },
    });

    await createAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "lead_import",
      entityType: "import_batch",
      details: {
        fileName: parsed.data.fileName,
        importDestination: destination,
        totalRows: rows.length,
        importedRows,
        duplicateRows,
        failedRows,
      },
    });

    revalidatePath("/imports");
    revalidatePath("/leads");
    revalidatePath("/dashloc");
    revalidatePath("/indiamart");
    revalidatePath("/export-leads");
    revalidatePath("/dashboard");

    return Response.json({
      totalRows: rows.length,
      importedRows,
      duplicateRows,
      failedRows,
    });
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Import failed.",
      },
      { status: 400 },
    );
  }
}
