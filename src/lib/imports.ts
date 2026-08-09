import * as XLSX from "xlsx";

import {
  APPLICATION_SEGMENTS,
  DEFAULT_LEAD_PRIORITY,
  DEFAULT_LEAD_STATUS,
  EXPORT_LEAD_SOURCE,
  EXPORT_SUB_SOURCES,
  LEAD_IMPORT_ALIASES,
  LEAD_PRIORITIES,
  QUOTATION_NEGOTIATION_STATUSES,
  LEAD_SAMPLE_STATUSES,
  LEAD_STATUSES,
  isStandardLeadSource,
  normalizeLeadSource,
} from "@/lib/constants";
import type {
  ImportPreviewResult,
  ImportPreviewRow,
  ImportDestination,
  LeadFieldKey,
  LeadImportRow,
} from "@/lib/types";
import {
  normalizeCompany,
  normalizeEmail,
  normalizeHeader,
  normalizePhone,
  normalizeText,
  parseDateValue,
  todayIsoDate,
} from "@/lib/utils";

function findMappedHeader(headers: string[], target: LeadFieldKey) {
  const aliases = LEAD_IMPORT_ALIASES[target];
  const headerMap = new Map(headers.map((header) => [normalizeHeader(header), header]));

  for (const alias of aliases) {
    const mapped = headerMap.get(normalizeHeader(alias));
    if (mapped) {
      return mapped;
    }
  }

  return null;
}

function scoreHeaderRow(row: unknown[]) {
  const normalizedRow = row.map((cell) => normalizeHeader(String(cell ?? "")));
  let score = 0;

  for (const aliases of Object.values(LEAD_IMPORT_ALIASES)) {
    if (aliases.some((alias) => normalizedRow.includes(normalizeHeader(alias)))) {
      score += 1;
    }
  }

  return score;
}

function inferSourceFromContext(fileName: string, rows: (string | number | null)[][]) {
  const normalizedFileName = fileName.toLowerCase();
  const contextText = [
    fileName,
    ...rows.slice(0, 5).flatMap((row) => row.map((cell) => String(cell ?? ""))),
  ]
    .join(" ")
    .toLowerCase();

  if (normalizedFileName.includes("dashloc") || contextText.includes("dashloc")) {
    return "DashLoc";
  }

  if (
    normalizedFileName.includes("meta") ||
    normalizedFileName.includes("facebook") ||
    normalizedFileName.includes("instagram") ||
    contextText.includes("meta lead") ||
    contextText.includes("facebook lead") ||
    contextText.includes("instagram lead")
  ) {
    return "Meta";
  }

  if (contextText.includes("cms") || contextText.includes("website")) {
    return "Website CMS";
  }

  if (contextText.includes("email") || contextText.includes("starred enquiries")) {
    return "Sales Email";
  }

  if (contextText.includes("indiamart") || contextText.includes("india mart")) {
    return "IndiaMART";
  }

  if (contextText.includes("export") || contextText.includes("international")) {
    return EXPORT_LEAD_SOURCE;
  }

  return null;
}

function buildRowObjects(sheet: XLSX.WorkSheet) {
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
    blankrows: false,
  });

  if (rows.length === 0) {
    throw new Error("The uploaded file is empty.");
  }

  let bestHeaderIndex = -1;
  let bestHeaderScore = -1;

  rows.slice(0, 20).forEach((row, index) => {
    const score = scoreHeaderRow(row);
    if (score > bestHeaderScore) {
      bestHeaderScore = score;
      bestHeaderIndex = index;
    }
  });

  if (bestHeaderIndex === -1 || bestHeaderScore < 2) {
    throw new Error("Unable to detect a valid header row in the uploaded file.");
  }

  const headerRow = rows[bestHeaderIndex].map((cell) => String(cell ?? "").trim());
  const dataRows = rows.slice(bestHeaderIndex + 1).filter((row) =>
    row.some((cell) => normalizeText(String(cell ?? ""))),
  );

  const rowObjects = dataRows.map((row) => {
    const record: Record<string, unknown> = {};
    headerRow.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });
    return record;
  });

  return { headers: headerRow, rowObjects };
}

export function parseImportFile(
  fileName: string,
  buffer: ArrayBuffer,
  importDestination: ImportDestination = "standard",
) {
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellDates: false,
  });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    throw new Error("The uploaded file did not contain a readable worksheet.");
  }

  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
    blankrows: false,
  });

  const inferredSource =
    importDestination === "indiamart"
      ? "IndiaMART"
      : importDestination === "export"
        ? EXPORT_LEAD_SOURCE
        : inferSourceFromContext(fileName, rows);
  const { headers, rowObjects } = buildRowObjects(sheet);
  const mappedColumns = (Object.keys(LEAD_IMPORT_ALIASES) as LeadFieldKey[]).reduce(
    (accumulator, key) => {
      const mapped = findMappedHeader(headers, key);
      if (mapped) {
        accumulator[key] = mapped;
      }
      return accumulator;
    },
    {} as Partial<Record<LeadFieldKey, string>>,
  );

  const previewRows = rowObjects.map((row, index) =>
    normalizeImportRow(index + 1, row, mappedColumns, inferredSource, importDestination),
  );

  return { fileName, importDestination, mappedColumns, previewRows };
}

function normalizeImportRow(
  rowNumber: number,
  row: Record<string, unknown>,
  mappedColumns: Partial<Record<LeadFieldKey, string>>,
  inferredSource: string | null,
  importDestination: ImportDestination,
): ImportPreviewRow {
  const readValue = (field: LeadFieldKey) => {
    const column = mappedColumns[field];
    return column ? normalizeText(String(row[column] ?? "")) : "";
  };

  const statusCandidate = readValue("status");
  const priorityCandidate = readValue("priority");
  const source = normalizeLeadSource(
    importDestination === "indiamart"
      ? "IndiaMART"
      : importDestination === "export"
        ? EXPORT_LEAD_SOURCE
        : readValue("source") || inferredSource || "",
  );
  const isExportLead = source === EXPORT_LEAD_SOURCE;
  const exportSubSourceCandidate = readValue("export_sub_source");
  const exportSubSource = EXPORT_SUB_SOURCES.find(
    (value) => value.toLowerCase() === exportSubSourceCandidate.toLowerCase(),
  ) ?? null;
  const applicationSegmentCandidate = readValue("application_segment");
  const applicationSegment = APPLICATION_SEGMENTS.find(
    (value) => value.toLowerCase() === applicationSegmentCandidate.toLowerCase(),
  ) ?? null;
  const quotationSentCandidate = readValue("quotation_sent");
  const negotiationStatusCandidate = readValue("negotiation_status");
  const sampleStatusCandidate = readValue("sample_status");
  const negotiationStatus = QUOTATION_NEGOTIATION_STATUSES.find(
    (value) => value.toLowerCase() === negotiationStatusCandidate.toLowerCase(),
  ) ?? null;
  const sampleStatus = LEAD_SAMPLE_STATUSES.find(
    (value) => value.toLowerCase() === sampleStatusCandidate.toLowerCase(),
  ) ?? null;
  const quotationSent = parseImportedBoolean(quotationSentCandidate);

  const data: LeadImportRow = {
    lead_id: readValue("lead_id") || null,
    date_received: parseDateValue(readValue("date_received")) ?? todayIsoDate(),
    source,
    customer_name: readValue("customer_name") || null,
    company_name: readValue("company_name") || null,
    email: normalizeEmail(readValue("email")),
    phone: normalizePhone(readValue("phone")),
    location: readValue("location") || null,
    application_segment: applicationSegment,
    product_interest: readValue("product_interest") || null,
    requirement: readValue("requirement") || null,
    assigned_to_label: readValue("assigned_to") || null,
    status: LEAD_STATUSES.includes(statusCandidate as never)
      ? (statusCandidate as LeadImportRow["status"])
      : DEFAULT_LEAD_STATUS,
    priority: LEAD_PRIORITIES.includes(priorityCandidate as never)
      ? (priorityCandidate as LeadImportRow["priority"])
      : DEFAULT_LEAD_PRIORITY,
    last_followup_date: parseDateValue(readValue("last_followup_date")),
    next_followup_date: parseDateValue(readValue("next_followup_date")),
    notes: readValue("notes") || null,
    export_sub_source: isExportLead ? exportSubSource : null,
    export_sub_source_other:
      isExportLead && exportSubSource === "Other" ? readValue("export_sub_source_other") || null : null,
    country: isExportLead ? readValue("country") || null : null,
    region: isExportLead ? readValue("region") || null : null,
    quantity: isExportLead ? readValue("quantity") || null : null,
    quantity_unit: isExportLead ? readValue("quantity_unit") || null : null,
    quotation_sent: quotationSent ?? false,
    currency: readValue("currency").toUpperCase() || null,
    estimated_value: parseImportedNumber(readValue("estimated_value")),
    pricing_basis: readValue("pricing_basis") || null,
    quoted_rate: readValue("quoted_rate") || null,
    quotation_shared_by: readValue("quotation_shared_by") || null,
    quotation_revision: readValue("quotation_revision") || null,
    negotiation_status: negotiationStatus,
    competitor_reference: readValue("competitor_reference") || null,
    destination_port: isExportLead ? readValue("destination_port") || null : null,
    incoterm: isExportLead ? readValue("incoterm").toUpperCase() || null : null,
    sample_status: sampleStatus,
    quotation_number: readValue("quotation_number") || null,
    quotation_date: parseDateValue(readValue("quotation_date")),
    payment_terms: readValue("payment_terms") || null,
    expected_closing_date: parseDateValue(readValue("expected_closing_date")),
    expected_dispatch_date: parseDateValue(readValue("expected_dispatch_date")),
    outcome_reason: readValue("outcome_reason") || null,
    commercial_notes: readValue("commercial_notes") || null,
  };

  const errors: string[] = [];

  if (!data.source) {
    errors.push("Source is required.");
  }

  if (importDestination === "standard" && !isStandardLeadSource(data.source)) {
    errors.push("Standard Leads imports must use Website CMS, Sales Email, DashLoc, or Meta as the source.");
  }

  if (isExportLead && exportSubSourceCandidate && !exportSubSource) {
    errors.push("Export sub-source must be Website, Email, Exhibition, Distributor, Referral, Direct, or Other.");
  }

  if (isExportLead && sampleStatusCandidate && !sampleStatus) {
    errors.push("Sample status is not recognized.");
  }

  if (applicationSegmentCandidate && !applicationSegment) {
    errors.push("Application is not recognized.");
  }

  if (quotationSentCandidate && quotationSent == null) {
    errors.push("Quotation sent must be Yes/No or True/False.");
  }

  if (negotiationStatusCandidate && !negotiationStatus) {
    errors.push("Negotiation status is not recognized.");
  }

  if (!data.customer_name && !data.company_name) {
    errors.push("Customer name or company name is required.");
  }

  if (!data.email && !data.phone && !data.company_name) {
    errors.push("At least one duplicate check field is required: email, phone, or company.");
  }

  if (readValue("date_received") && !parseDateValue(readValue("date_received"))) {
    errors.push("Date received could not be parsed.");
  }

  return {
    rowNumber,
    state: errors.length ? "invalid" : "ready",
    errors,
    duplicateReasons: [],
    data,
  };
}

function parseImportedNumber(value: string) {
  const normalized = value.replace(/,/g, "").trim();
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseImportedBoolean(value: string) {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (["yes", "y", "true", "1", "sent", "shared"].includes(normalized)) return true;
  if (["no", "n", "false", "0", "not sent", "pending"].includes(normalized)) return false;
  return null;
}

export function buildImportPreview(
  rawPreview: ReturnType<typeof parseImportFile>,
  existingMatches: {
    emails: Set<string>;
    phones: Set<string>;
    companies: Set<string>;
  },
): ImportPreviewResult {
  const seenEmails = new Set<string>();
  const seenPhones = new Set<string>();
  const seenCompanies = new Set<string>();

  const previewRows = rawPreview.previewRows.map((preview) => {
    const duplicateReasons = [...preview.duplicateReasons];
    const email = normalizeEmail(preview.data.email);
    const phone = normalizePhone(preview.data.phone);
    const company = normalizeCompany(preview.data.company_name);

    if (email && (existingMatches.emails.has(email) || seenEmails.has(email))) {
      duplicateReasons.push("Duplicate email detected.");
    }
    if (phone && (existingMatches.phones.has(phone) || seenPhones.has(phone))) {
      duplicateReasons.push("Duplicate phone detected.");
    }
    if (company && (existingMatches.companies.has(company) || seenCompanies.has(company))) {
      duplicateReasons.push("Duplicate company detected.");
    }

    if (email) seenEmails.add(email);
    if (phone) seenPhones.add(phone);
    if (company) seenCompanies.add(company);

    const state: ImportPreviewRow["state"] =
      preview.errors.length > 0
        ? "invalid"
        : duplicateReasons.length > 0
          ? "duplicate"
          : "ready";

    return {
      ...preview,
      state,
      duplicateReasons,
    };
  });

  const totalRows = previewRows.length;
  const duplicateRows = previewRows.filter((row) => row.state === "duplicate").length;
  const failedRows = previewRows.filter((row) => row.state === "invalid").length;
  const importedCandidates = previewRows.filter((row) => row.state === "ready").length;

  return {
    fileName: rawPreview.fileName,
    importDestination: rawPreview.importDestination,
    totalRows,
    importedCandidates,
    duplicateRows,
    failedRows,
    mappedColumns: rawPreview.mappedColumns,
    previewRows,
    normalizedRows: previewRows.map((row) => row.data),
  };
}
