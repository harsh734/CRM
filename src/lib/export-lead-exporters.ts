import { readFile } from "node:fs/promises";
import path from "node:path";

import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import * as XLSX from "xlsx";

import { isTerminalLeadStatus } from "@/lib/constants";
import type { LeadWithAssignee } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;
const MARGIN = 26;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const COLUMNS = [
  { label: "#", width: 22 },
  { label: "Lead", width: 154 },
  { label: "Date", width: 66 },
  { label: "Country", width: 68 },
  { label: "Channel", width: 66 },
  { label: "Stage", width: 78 },
  { label: "Priority", width: 56 },
  { label: "Value", width: 80 },
  { label: "Assigned", width: 82 },
  { label: "Follow-up", width: 92 },
] as const;

export function buildExportLeadsExcelBuffer(leads: LeadWithAssignee[]) {
  const workbook = XLSX.utils.book_new();
  const generatedOn = formatDateTime(new Date());
  const title = "Responsive Industries Export Leads";
  const subSourceCounts = countRows(leads.map((lead) => lead.export_sub_source || "Not set"));
  const countryCounts = countRows(leads.map((lead) => lead.country || "Not set"));
  const statusCounts = countRows(leads.map((lead) => lead.status));

  const overview = XLSX.utils.aoa_to_sheet([
    [title],
    ["International enquiry and conversion summary"],
    [],
    ["Generated On", generatedOn],
    ["Total Export Leads", leads.length],
    ["Open Pipeline", leads.filter((lead) => !isTerminalLeadStatus(lead.status)).length],
    ["Hot Leads", leads.filter((lead) => lead.priority === "Hot").length],
    ["Won Leads", leads.filter((lead) => lead.status === "Won").length],
    [],
    ["Sub-source Breakdown"],
    ["Sub-source", "Count"],
    ...subSourceCounts,
    [],
    ["Top Countries"],
    ["Country", "Count"],
    ...countryCounts,
    [],
    ["Status Breakdown"],
    ["Status", "Count"],
    ...statusCounts,
  ]);
  overview["!cols"] = [{ wch: 28 }, { wch: 24 }];
  overview["!merges"] = [XLSX.utils.decode_range("A1:B1"), XLSX.utils.decode_range("A2:B2")];

  const headers = [
    "Sr.", "Lead ID", "Received Date", "Export Source", "Sub-source", "Other Sub-source",
    "Customer Name", "Company Name", "Country", "State / Province / Region", "City", "Address",
    "Email", "Phone", "Application", "Product Interest",
    "Requirement", "Quotation Sent", "Quantity", "Unit", "Currency", "Estimated Value", "Pricing Basis", "Quoted Rate", "Destination Port", "Incoterm",
    "Sample Status", "Quotation Number", "Quotation Shared By", "Quotation Date", "Quotation Revision", "Negotiation Status", "Competitor Reference", "Payment Terms", "Expected Closing",
    "Expected Dispatch", "Outcome Reason", "Commercial Notes", "Assigned Person", "Status", "Priority", "Last Follow-up", "Next Follow-up", "Notes",
  ];
  const rows = leads.map((lead, index) => [
    index + 1,
    lead.lead_id,
    formatDate(lead.date_received),
    "Export",
    lead.export_sub_source ?? "",
    lead.export_sub_source_other ?? "",
    lead.customer_name ?? "",
    lead.company_name ?? "",
    lead.country ?? "",
    lead.region ?? "",
    lead.city ?? "",
    lead.location ?? "",
    lead.email ?? "",
    lead.phone ?? "",
    lead.application_segment ?? "",
    lead.product_interest ?? "",
    lead.requirement ?? "",
    lead.quotation_sent ? "Yes" : "No",
    lead.quantity ?? "",
    lead.quantity_unit ?? "",
    lead.currency ?? "",
    lead.estimated_value ?? "",
    lead.pricing_basis ?? "",
    lead.quoted_rate ?? "",
    lead.destination_port ?? "",
    lead.incoterm ?? "",
    lead.sample_status ?? "",
    lead.quotation_number ?? "",
    lead.quotation_shared_by ?? "",
    formatDate(lead.quotation_date),
    lead.quotation_revision ?? "",
    lead.negotiation_status ?? "",
    lead.competitor_reference ?? "",
    lead.payment_terms ?? "",
    formatDate(lead.expected_closing_date),
    formatDate(lead.expected_dispatch_date),
    lead.outcome_reason ?? "",
    lead.commercial_notes ?? "",
    lead.assigned_person_name ?? "",
    lead.status,
    lead.priority,
    formatDate(lead.last_followup_date),
    formatDate(lead.next_followup_date),
    lead.notes ?? "",
  ]);
  const register = XLSX.utils.aoa_to_sheet([
    [title],
    ["Complete international lead register"],
    [`Generated On: ${generatedOn}`],
    [],
    headers,
    ...rows,
  ]);
  register["!cols"] = headers.map((header) => ({
    wch: ["Requirement", "Notes"].includes(header)
      ? 48
      : ["Company Name", "Email", "Address"].includes(header)
        ? 30
        : Math.max(12, Math.min(26, header.length + 4)),
  }));
  const registerLastColumn = XLSX.utils.encode_col(headers.length - 1);
  register["!autofilter"] = { ref: `A5:${registerLastColumn}${rows.length + 5}` };
  register["!freeze"] = { xSplit: 0, ySplit: 5, topLeftCell: "A6", activePane: "bottomLeft", state: "frozen" };
  register["!merges"] = [
    XLSX.utils.decode_range(`A1:${registerLastColumn}1`),
    XLSX.utils.decode_range(`A2:${registerLastColumn}2`),
    XLSX.utils.decode_range(`A3:${registerLastColumn}3`),
  ];

  XLSX.utils.book_append_sheet(workbook, overview, "Overview");
  XLSX.utils.book_append_sheet(workbook, register, "Export Lead Register");
  workbook.Props = {
    Title: title,
    Subject: "Responsive Industries international lead register",
    Author: "Responsive Industries CRM System",
    Company: "Responsive Industries",
  };

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

export async function buildExportLeadsPdfBuffer(leads: LeadWithAssignee[]) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await readLogo();
  const embeddedLogo = logo ? await pdf.embedPng(logo) : null;
  let pageNumber = 0;
  let page = createPage();
  let y = drawHeader(page);
  drawTableHeader(page, y);
  y -= 27;

  leads.forEach((lead, index) => {
    const rowHeight = 50;
    if (y - rowHeight < 34) {
      page = createPage();
      y = drawHeader(page);
      drawTableHeader(page, y);
      y -= 27;
    }
    drawRow(page, lead, index, y, rowHeight);
    y -= rowHeight;
  });

  return Buffer.from(await pdf.save());

  function createPage() {
    pageNumber += 1;
    const nextPage = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    nextPage.drawRectangle({ x: 0, y: PAGE_HEIGHT - 8, width: PAGE_WIDTH, height: 8, color: rgb(0.06, 0.11, 0.2) });
    nextPage.drawText(`Responsive Industries CRM | Export Leads | Page ${pageNumber}`, {
      x: MARGIN,
      y: 14,
      size: 8,
      font,
      color: rgb(0.5, 0.57, 0.65),
    });
    return nextPage;
  }

  function drawHeader(target: PDFPage) {
    if (embeddedLogo) {
      const dimensions = embeddedLogo.scale(0.16);
      target.drawImage(embeddedLogo, { x: MARGIN, y: PAGE_HEIGHT - 56, width: dimensions.width, height: dimensions.height });
    }
    target.drawText("Export Leads", { x: 190, y: PAGE_HEIGHT - 43, size: 20, font: bold, color: rgb(0.07, 0.16, 0.35) });
    target.drawText("International enquiry and conversion register", { x: 190, y: PAGE_HEIGHT - 61, size: 10, font, color: rgb(0.4, 0.47, 0.57) });
    const generated = `Generated ${formatDateTime(new Date())} | ${leads.length} leads`;
    target.drawText(generated, { x: PAGE_WIDTH - MARGIN - font.widthOfTextAtSize(generated, 9), y: PAGE_HEIGHT - 48, size: 9, font, color: rgb(0.4, 0.47, 0.57) });
    return PAGE_HEIGHT - 88;
  }

  function drawTableHeader(target: PDFPage, topY: number) {
    target.drawRectangle({ x: MARGIN, y: topY - 19, width: CONTENT_WIDTH, height: 23, color: rgb(0.07, 0.16, 0.35) });
    let x = MARGIN;
    COLUMNS.forEach((column) => {
      target.drawText(column.label, { x: x + 5, y: topY - 12, size: 8.2, font: bold, color: rgb(1, 1, 1) });
      x += column.width;
    });
  }

  function drawRow(target: PDFPage, lead: LeadWithAssignee, index: number, topY: number, height: number) {
    target.drawRectangle({
      x: MARGIN,
      y: topY - height + 2,
      width: CONTENT_WIDTH,
      height,
      color: index % 2 === 0 ? rgb(0.995, 0.997, 1) : rgb(0.97, 0.98, 0.99),
      borderColor: rgb(0.89, 0.92, 0.95),
      borderWidth: 0.6,
    });
    const channel = lead.export_sub_source === "Other" ? lead.export_sub_source_other || "Other" : lead.export_sub_source || "Not set";
    const value = lead.estimated_value == null ? "Not set" : `${lead.currency || ""} ${lead.estimated_value.toLocaleString("en-IN")}`.trim();
    const cells = [
      String(index + 1),
      lead.company_name || lead.customer_name || "Unnamed lead",
      formatDate(lead.date_received),
      lead.country || "Not set",
      channel,
      lead.status,
      lead.priority,
      value,
      lead.assigned_person_name || "Unassigned",
      formatDate(lead.next_followup_date),
    ];
    let x = MARGIN;
    cells.forEach((cell, cellIndex) => {
      const column = COLUMNS[cellIndex];
      drawWrapped(target, cell, x + 5, topY - 13, column.width - 10, cellIndex === 1 ? bold : font, cellIndex === 1 ? 8.8 : 8.1);
      x += column.width;
    });
  }
}

function drawWrapped(page: PDFPage, value: string, x: number, y: number, maxWidth: number, font: PDFFont, size: number) {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === 2) break;
    }
  }
  if (line && lines.length < 3) lines.push(line);
  lines.slice(0, 3).forEach((text, index) => page.drawText(text, { x, y: y - index * 10, size, font, color: rgb(0.16, 0.24, 0.34) }));
}

function countRows(values: string[]) {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return Array.from(counts.entries()).sort((left, right) => right[1] - left[1]);
}

async function readLogo() {
  try {
    return await readFile(path.join(process.cwd(), "public", "responsive-logo.png"));
  } catch {
    return null;
  }
}
