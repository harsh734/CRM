import { readFile } from "node:fs/promises";
import path from "node:path";

import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from "pdf-lib";
import * as XLSX from "xlsx";

import { getLeadSourceLabel, isTerminalLeadStatus } from "@/lib/constants";
import type { LeadWithAssignee } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

const PDF_PAGE_WIDTH = 842;
const PDF_PAGE_HEIGHT = 595;
const PDF_MARGIN_X = 26;
const PDF_MARGIN_BOTTOM = 28;
const PDF_CONTENT_WIDTH = PDF_PAGE_WIDTH - PDF_MARGIN_X * 2;

const TABLE_COLUMNS = [
  { label: "#", width: 22 },
  { label: "Lead Details", width: 190 },
  { label: "Date", width: 62 },
  { label: "Contact", width: 118 },
  { label: "Source", width: 76 },
  { label: "Stage", width: 78 },
  { label: "Priority", width: 56 },
  { label: "Assigned", width: 82 },
  { label: "Follow-up", width: 106 },
] as const;

type BadgeColors = {
  background: ReturnType<typeof rgb>;
  text: ReturnType<typeof rgb>;
};

type ExportMeta = {
  fileTitle?: string;
  reportSubtitle?: string;
  worksheetName?: string;
};

export function buildExcelBuffer(leads: LeadWithAssignee[], meta: ExportMeta = {}) {
  const workbook = XLSX.utils.book_new();
  const fileTitle = meta.fileTitle ?? "Responsive Industries Lead Management System";
  const reportSubtitle = meta.reportSubtitle ?? "Lead Export Summary";
  const worksheetName = meta.worksheetName ?? "Lead Register";
  const generatedOn = formatDateTime(new Date());

  const openLeads = leads.filter((lead) => !isTerminalLeadStatus(lead.status)).length;
  const hotLeads = leads.filter((lead) => lead.priority === "Hot").length;
  const assignedLeads = leads.filter((lead) => Boolean(lead.assigned_person_name)).length;
  const pendingFollowUps = leads.filter(
    (lead) => Boolean(lead.next_followup_date) && !isTerminalLeadStatus(lead.status),
  ).length;

  const sourceCounts = buildExcelCountRows(leads.map((lead) => getLeadSourceLabel(lead.source)));
  const statusCounts = buildExcelCountRows(leads.map((lead) => lead.status));
  const leadRegisterHeaders = [
    "Sr.",
    "Lead ID",
    "Received Date",
    "Source",
    "Customer Name",
    "Company Name",
    "Email",
    "Phone",
    "Country",
    "State / Province / Region",
    "City",
    "Address",
    "Application",
    "Product Interest",
    "Requirement",
    "Quotation Sent",
    "Currency",
    "Quoted / Estimated Value",
    "Pricing Basis",
    "Quoted Rate",
    "Sample Status",
    "Quotation Number",
    "Quotation Shared By",
    "Quotation Date",
    "Quotation Revision",
    "Negotiation Status",
    "Competitor Reference",
    "Payment Terms",
    "Expected Closing",
    "Expected Dispatch",
    "Outcome Reason",
    "Commercial Notes",
    "Assigned Person",
    "Status",
    "Priority",
    "Last Follow-up",
    "Next Follow-up",
    "Notes",
  ];
  const followUpHeaders = [
    "Sr.",
    "Lead ID",
    "Lead",
    "Customer",
    "Source",
    "Assigned Person",
    "Status",
    "Priority",
    "Last Follow-up",
    "Next Follow-up",
    "Phone",
    "Email",
    "Country",
    "State / Province / Region",
    "City",
    "Address",
    "Application",
    "Quotation Sent",
    "Quoted / Estimated Value",
    "Negotiation Status",
    "Notes",
  ];
  const followUpRows = [...leads]
    .sort((left, right) => compareNullableDates(left.next_followup_date, right.next_followup_date))
    .map((lead, index) => [
      index + 1,
      lead.lead_id,
      lead.company_name ?? lead.customer_name ?? "",
      lead.customer_name ?? "",
      getLeadSourceLabel(lead.source),
      lead.assigned_person_name ?? "Unassigned",
      lead.status,
      lead.priority,
      formatDate(lead.last_followup_date),
      formatDate(lead.next_followup_date),
      lead.phone ?? "",
      lead.email ?? "",
      lead.country ?? "",
      lead.region ?? "",
      lead.city ?? "",
      lead.location ?? "",
      lead.application_segment ?? "",
      lead.quotation_sent ? "Yes" : "No",
      formatCommercialCellValue(lead),
      lead.negotiation_status ?? "",
      compact(lead.notes ?? "", 120),
    ]);

  const overviewSheet = XLSX.utils.aoa_to_sheet([
    [fileTitle],
    [reportSubtitle],
    [],
    ["Generated On", generatedOn],
    ["Total Leads", leads.length],
    ["Open Leads", openLeads],
    ["Hot Leads", hotLeads],
    ["Assigned Leads", assignedLeads],
    ["Pending Follow-ups", pendingFollowUps],
    [],
    ["Source Breakdown"],
    ["Source", "Count"],
    ...sourceCounts,
    [],
    ["Status Breakdown"],
    ["Status", "Count"],
    ...statusCounts,
  ]);
  overviewSheet["!cols"] = [{ wch: 24 }, { wch: 24 }];
  overviewSheet["!rows"] = [{ hpt: 26 }, { hpt: 20 }];
  overviewSheet["!merges"] = [
    XLSX.utils.decode_range("A1:B1"),
    XLSX.utils.decode_range("A2:B2"),
  ];

  const leadRows = [
    [fileTitle],
    [reportSubtitle],
    [`Generated On: ${generatedOn}`],
    [],
    leadRegisterHeaders,
    ...leads.map((lead, index) => [
      index + 1,
      lead.lead_id,
      formatDate(lead.date_received),
      getLeadSourceLabel(lead.source),
      lead.customer_name ?? "",
      lead.company_name ?? "",
      lead.email ?? "",
      lead.phone ?? "",
      lead.country ?? "",
      lead.region ?? "",
      lead.city ?? "",
      lead.location ?? "",
      lead.application_segment ?? "",
      lead.product_interest ?? "",
      lead.requirement ?? "",
      lead.quotation_sent ? "Yes" : "No",
      lead.currency ?? "",
      lead.estimated_value ?? "",
      lead.pricing_basis ?? "",
      lead.quoted_rate ?? "",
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
    ]),
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(leadRows);
  worksheet["!cols"] = leadRegisterHeaders.map((header) => ({
    wch: [
      "Requirement",
      "Notes",
      "Commercial Notes",
    ].includes(header)
      ? 48
      : ["Company Name", "Email", "Address", "Payment Terms", "Pricing Basis"].includes(header)
        ? 30
        : ["Product Interest", "Customer Name"].includes(header)
          ? 22
          : Math.max(12, Math.min(26, header.length + 4)),
  }));
  const leadRegisterLastColumn = XLSX.utils.encode_col(leadRegisterHeaders.length - 1);
  worksheet["!rows"] = [{ hpt: 26 }, { hpt: 20 }, { hpt: 18 }, { hpt: 8 }, { hpt: 20 }];
  worksheet["!autofilter"] = { ref: `A5:${leadRegisterLastColumn}${leadRows.length}` };
  worksheet["!freeze"] = { xSplit: 0, ySplit: 5, topLeftCell: "A6", activePane: "bottomLeft", state: "frozen" };
  worksheet["!merges"] = [
    XLSX.utils.decode_range(`A1:${leadRegisterLastColumn}1`),
    XLSX.utils.decode_range(`A2:${leadRegisterLastColumn}2`),
    XLSX.utils.decode_range(`A3:${leadRegisterLastColumn}3`),
  ];

  const followUpSheet = XLSX.utils.aoa_to_sheet([
    [fileTitle],
    [`${worksheetName} Follow-up View`],
    [`Generated On: ${generatedOn}`],
    [],
    followUpHeaders,
    ...followUpRows,
  ]);
  followUpSheet["!cols"] = [
    ...followUpHeaders.map((header) => ({
      wch: ["Lead", "Notes", "Address"].includes(header)
        ? 36
        : ["Email"].includes(header)
          ? 30
          : Math.max(12, Math.min(26, header.length + 4)),
    })),
  ];
  const followUpLastColumn = XLSX.utils.encode_col(followUpHeaders.length - 1);
  followUpSheet["!rows"] = [{ hpt: 26 }, { hpt: 20 }, { hpt: 18 }, { hpt: 8 }, { hpt: 20 }];
  followUpSheet["!merges"] = [
    XLSX.utils.decode_range(`A1:${followUpLastColumn}1`),
    XLSX.utils.decode_range(`A2:${followUpLastColumn}2`),
    XLSX.utils.decode_range(`A3:${followUpLastColumn}3`),
  ];
  followUpSheet["!autofilter"] = { ref: `A5:${followUpLastColumn}${followUpRows.length + 5}` };
  followUpSheet["!freeze"] = { xSplit: 0, ySplit: 5, topLeftCell: "A6", activePane: "bottomLeft", state: "frozen" };

  XLSX.utils.book_append_sheet(workbook, overviewSheet, "Overview");
  XLSX.utils.book_append_sheet(workbook, worksheet, worksheetName);
  XLSX.utils.book_append_sheet(workbook, followUpSheet, "Follow-up View");
  workbook.Props = {
    Title: fileTitle,
    Subject: reportSubtitle,
    Author: "Responsive Industries Lead Management System",
    Company: "Responsive Industries",
  };

  return XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  });
}

function buildExcelCountRows(values: string[]) {
  const counts = new Map<string, number>();

  values.forEach((value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return Array.from(counts.entries()).sort((left, right) => right[1] - left[1]);
}

export async function buildPdfBuffer(leads: LeadWithAssignee[], meta: ExportMeta = {}) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logoBytes = await readOptionalLogo();
  const logoImage = logoBytes ? await pdf.embedPng(logoBytes) : null;
  const summary = buildPdfSummary(leads);

  let pageNumber = 0;
  let rowIndex = 0;
  let currentPage = createPage();
  let cursorY = drawReportHeader(currentPage, pageNumber, font, bold, logoImage, summary, meta);
  cursorY = drawSummaryPanels(currentPage, cursorY, font, bold, summary);
  cursorY = drawRegisterSectionHeader(currentPage, cursorY, font, bold, summary.total);
  drawTableHeader(currentPage, cursorY, bold);
  cursorY -= 28;

  for (const lead of leads) {
    const rowHeight = getRowHeight(lead, font, bold);

    if (cursorY - rowHeight < PDF_MARGIN_BOTTOM + 12) {
      currentPage = createPage();
      cursorY = drawReportHeader(currentPage, pageNumber, font, bold, logoImage, summary, meta);
      cursorY = drawRegisterSectionHeader(currentPage, cursorY, font, bold, summary.total);
      drawTableHeader(currentPage, cursorY, bold);
      cursorY -= 28;
    }

    drawLeadRow(currentPage, lead, rowIndex, cursorY, rowHeight, font, bold);
    cursorY -= rowHeight;
    rowIndex += 1;
  }

  return Buffer.from(await pdf.save());

  function createPage() {
    pageNumber += 1;
    const page = pdf.addPage([PDF_PAGE_WIDTH, PDF_PAGE_HEIGHT]);

    page.drawRectangle({
      x: 0,
      y: 0,
      width: PDF_PAGE_WIDTH,
      height: PDF_PAGE_HEIGHT,
      color: rgb(1, 1, 1),
    });

    page.drawRectangle({
      x: 0,
      y: PDF_PAGE_HEIGHT - 8,
      width: PDF_PAGE_WIDTH,
      height: 8,
      color: rgb(0.06, 0.11, 0.2),
    });

    const footerText = "Responsive Industries internal lead export";
    page.drawText(footerText, {
      x: PDF_MARGIN_X,
      y: 14,
      size: 8,
      font,
      color: rgb(0.57, 0.63, 0.7),
    });

    return page;
  }
}

function buildPdfSummary(leads: LeadWithAssignee[]) {
  const sourceCounts = buildExcelCountRows(leads.map((lead) => getLeadSourceLabel(lead.source)));
  const statusCounts = buildExcelCountRows(leads.map((lead) => lead.status));

  return {
    total: leads.length,
    hot: leads.filter((lead) => lead.priority === "Hot").length,
    open: leads.filter((lead) => !isTerminalLeadStatus(lead.status)).length,
    assigned: leads.filter((lead) => Boolean(lead.assigned_person_name)).length,
    pending: leads.filter(
      (lead) => Boolean(lead.next_followup_date) && !isTerminalLeadStatus(lead.status),
    ).length,
    sourceCounts,
    statusCounts,
    generatedOn: formatDateTime(new Date()),
  };
}

function drawReportHeader(
  page: PDFPage,
  pageNumber: number,
  font: PDFFont,
  bold: PDFFont,
  logoImage: PDFImage | null,
  summary: ReturnType<typeof buildPdfSummary>,
  meta: ExportMeta,
) {
  const fileTitle = meta.fileTitle ?? "Lead Management System";
  const reportSubtitle = meta.reportSubtitle ?? "Responsive Industries Lead Export Report";

  if (logoImage) {
    const dimensions = logoImage.scale(0.18);
    page.drawImage(logoImage, {
      x: PDF_MARGIN_X,
      y: PDF_PAGE_HEIGHT - 56,
      width: dimensions.width,
      height: dimensions.height,
    });
  }

  page.drawText(fileTitle, {
    x: logoImage ? 182 : PDF_MARGIN_X,
    y: PDF_PAGE_HEIGHT - 46,
    size: 20,
    font: bold,
    color: rgb(0.07, 0.16, 0.35),
  });

  page.drawText(reportSubtitle, {
    x: logoImage ? 182 : PDF_MARGIN_X,
    y: PDF_PAGE_HEIGHT - 67,
    size: 10.5,
    font,
    color: rgb(0.39, 0.47, 0.57),
  });

  const generatedOn = `Generated on ${summary.generatedOn}`;
  const pageLabel = `Page ${pageNumber}`;

  page.drawText(generatedOn, {
    x: PDF_PAGE_WIDTH - PDF_MARGIN_X - font.widthOfTextAtSize(generatedOn, 10),
    y: PDF_PAGE_HEIGHT - 46,
    size: 10,
    font,
    color: rgb(0.39, 0.47, 0.57),
  });

  page.drawText(pageLabel, {
    x: PDF_PAGE_WIDTH - PDF_MARGIN_X - font.widthOfTextAtSize(pageLabel, 10),
    y: PDF_PAGE_HEIGHT - 63,
    size: 10,
    font,
    color: rgb(0.39, 0.47, 0.57),
  });

  return PDF_PAGE_HEIGHT - 98;
}

function drawSummaryPanels(
  page: PDFPage,
  startY: number,
  font: PDFFont,
  bold: PDFFont,
  summary: ReturnType<typeof buildPdfSummary>,
) {
  const cards = [
    { label: "Total Leads", value: String(summary.total), tint: rgb(0.96, 0.97, 0.99), text: rgb(0.09, 0.2, 0.42) },
    { label: "Open Pipeline", value: String(summary.open), tint: rgb(1, 0.97, 0.89), text: rgb(0.53, 0.35, 0.02) },
    { label: "Hot Leads", value: String(summary.hot), tint: rgb(0.99, 0.93, 0.93), text: rgb(0.68, 0.16, 0.14) },
    { label: "Assigned", value: String(summary.assigned), tint: rgb(0.93, 0.97, 0.95), text: rgb(0.08, 0.39, 0.26) },
    { label: "Pending Follow-up", value: String(summary.pending), tint: rgb(0.92, 0.96, 1), text: rgb(0.12, 0.35, 0.63) },
  ];

  const gap = 10;
  const cardWidth = (PDF_CONTENT_WIDTH - gap * 4) / 5;
  const cardHeight = 50;

  cards.forEach((card, index) => {
    const x = PDF_MARGIN_X + index * (cardWidth + gap);

    page.drawRectangle({
      x,
      y: startY - cardHeight,
      width: cardWidth,
      height: cardHeight,
      color: card.tint,
      borderColor: rgb(0.88, 0.91, 0.95),
      borderWidth: 1,
    });

    page.drawText(card.label, {
      x: x + 10,
      y: startY - 15,
      size: 8.2,
      font,
      color: rgb(0.42, 0.49, 0.58),
    });

    page.drawText(card.value, {
      x: x + 10,
      y: startY - 36,
      size: 18,
      font: bold,
      color: card.text,
    });
  });

  const panelTop = startY - cardHeight - 18;
  const panelGap = 14;
  const panelWidth = (PDF_CONTENT_WIDTH - panelGap) / 2;
  const leftX = PDF_MARGIN_X;
  const rightX = PDF_MARGIN_X + panelWidth + panelGap;
  const panelHeight = 92;

  drawBreakdownPanel(page, leftX, panelTop, panelWidth, panelHeight, "Source Breakdown", summary.sourceCounts, font, bold);
  drawBreakdownPanel(page, rightX, panelTop, panelWidth, panelHeight, "Status Breakdown", summary.statusCounts, font, bold);

  return panelTop - panelHeight - 18;
}

function drawBreakdownPanel(
  page: PDFPage,
  x: number,
  topY: number,
  width: number,
  height: number,
  title: string,
  entries: Array<[string, number]>,
  font: PDFFont,
  bold: PDFFont,
) {
  page.drawRectangle({
    x,
    y: topY - height,
    width,
    height,
    color: rgb(0.985, 0.989, 0.995),
    borderColor: rgb(0.88, 0.91, 0.95),
    borderWidth: 1,
  });

  page.drawText(title, {
    x: x + 12,
    y: topY - 16,
    size: 10,
    font: bold,
    color: rgb(0.07, 0.16, 0.35),
  });

  const visibleLimit = entries.length > 4 ? 3 : 4;
  const visibleEntries = entries.slice(0, visibleLimit);
  let currentY = topY - 34;

  visibleEntries.forEach(([label, value]) => {
    const safeLabel = compact(label, 28);
    const valueText = String(value);
    page.drawText(safeLabel, {
      x: x + 12,
      y: currentY,
      size: 8.8,
      font,
      color: rgb(0.27, 0.35, 0.45),
    });
    page.drawText(valueText, {
      x: x + width - 14 - bold.widthOfTextAtSize(valueText, 9),
      y: currentY,
      size: 9,
      font: bold,
      color: rgb(0.07, 0.16, 0.35),
    });
    currentY -= 16;
  });

  if (entries.length > visibleEntries.length) {
    page.drawText(`+${entries.length - visibleEntries.length} more`, {
      x: x + 12,
      y: topY - height + 10,
      size: 8,
      font,
      color: rgb(0.5, 0.56, 0.64),
    });
  }
}

function drawRegisterSectionHeader(
  page: PDFPage,
  y: number,
  font: PDFFont,
  bold: PDFFont,
  totalLeads: number,
) {
  page.drawText("Lead Register", {
    x: PDF_MARGIN_X,
    y,
    size: 11,
    font: bold,
    color: rgb(0.07, 0.16, 0.35),
  });

  const helperText = `${totalLeads} leads exported with source, contact, pipeline, assignment, and follow-up details.`;
  page.drawText(helperText, {
    x: PDF_MARGIN_X,
    y: y - 15,
    size: 8.7,
    font,
    color: rgb(0.42, 0.49, 0.58),
  });

  return y - 30;
}

function drawTableHeader(page: PDFPage, y: number, bold: PDFFont) {
  page.drawRectangle({
    x: PDF_MARGIN_X,
    y: y - 18,
    width: PDF_CONTENT_WIDTH,
    height: 22,
    color: rgb(0.07, 0.16, 0.35),
  });

  let columnX = PDF_MARGIN_X;
  for (const column of TABLE_COLUMNS) {
    page.drawText(column.label, {
      x: columnX + 6,
      y: y - 11,
      size: 8.5,
      font: bold,
      color: rgb(1, 1, 1),
    });
    columnX += column.width;
  }
}

function drawLeadRow(
  page: PDFPage,
  lead: LeadWithAssignee,
  rowIndex: number,
  y: number,
  rowHeight: number,
  font: PDFFont,
  bold: PDFFont,
) {
  page.drawRectangle({
    x: PDF_MARGIN_X,
    y: y - rowHeight + 2,
    width: PDF_CONTENT_WIDTH,
    height: rowHeight,
    color: rowIndex % 2 === 0 ? rgb(0.995, 0.996, 0.999) : rgb(0.973, 0.98, 0.991),
    borderColor: rgb(0.9, 0.93, 0.96),
    borderWidth: 0.6,
  });

  let columnX = PDF_MARGIN_X;
  const topY = y - 12;

  drawSimpleLines(page, columnX + 6, topY, [String(rowIndex + 1)], font, 8.5, rgb(0.39, 0.47, 0.57));
  columnX += TABLE_COLUMNS[0].width;

  const leadName = lead.company_name || lead.customer_name || "Unnamed lead";
  const leadMeta = [
    lead.customer_name ? `Contact: ${lead.customer_name}` : null,
    `ID: ${lead.lead_id}`,
  ]
    .filter(Boolean)
    .join(" | ");
  const leadRequirement = compact(lead.requirement || "No requirement details available.", 140);
  const leadLines: TextLine[] = [
    ...fitTextLines(leadName, bold, 10, TABLE_COLUMNS[1].width - 12, 2).map((text) => ({
      text,
      font: bold,
      size: 10,
      color: rgb(0.07, 0.16, 0.35),
    })),
    ...fitTextLines(leadMeta, font, 8.2, TABLE_COLUMNS[1].width - 12, 1).map((text) => ({
      text,
      font,
      size: 8.2,
      color: rgb(0.39, 0.47, 0.57),
    })),
    ...fitTextLines(leadRequirement, font, 8.4, TABLE_COLUMNS[1].width - 12, 2).map((text) => ({
      text,
      font,
      size: 8.4,
      color: rgb(0.27, 0.35, 0.45),
    })),
  ];

  drawTextLines(
    page,
    columnX + 6,
    topY,
    leadLines,
  );
  columnX += TABLE_COLUMNS[1].width;

  drawSimpleLines(
    page,
    columnX + 6,
    topY,
    fitTextLines(formatDate(lead.date_received), font, 8.5, TABLE_COLUMNS[2].width - 12, 2),
    font,
    8.5,
    rgb(0.17, 0.25, 0.35),
  );
  columnX += TABLE_COLUMNS[2].width;

  const contactLines = [
    ...fitTextLines(lead.email || "No email", font, 8.5, TABLE_COLUMNS[3].width - 12, 1),
    ...fitTextLines(lead.phone || "No phone", font, 8.5, TABLE_COLUMNS[3].width - 12, 1),
    ...fitTextLines(lead.location || "Location not set", font, 8.2, TABLE_COLUMNS[3].width - 12, 1),
  ];
  drawSimpleLines(page, columnX + 6, topY, contactLines, font, 8.5, rgb(0.17, 0.25, 0.35));
  columnX += TABLE_COLUMNS[3].width;

  drawTag(
    page,
    columnX + 6,
    y - 20,
    getLeadSourceLabel(lead.source),
    getSourceTagColors(lead.source),
    font,
    TABLE_COLUMNS[4].width - 12,
  );
  columnX += TABLE_COLUMNS[4].width;

  drawSimpleLines(
    page,
    columnX + 6,
    topY,
    fitTextLines(lead.status, font, 8.4, TABLE_COLUMNS[5].width - 12, 2),
    font,
    8.4,
    rgb(0.17, 0.25, 0.35),
  );
  columnX += TABLE_COLUMNS[5].width;

  drawTag(
    page,
    columnX + 6,
    y - 20,
    lead.priority,
    getPriorityTagColors(lead.priority),
    font,
    TABLE_COLUMNS[6].width - 12,
  );
  columnX += TABLE_COLUMNS[6].width;

  drawSimpleLines(
    page,
    columnX + 6,
    topY,
    fitTextLines(lead.assigned_person_name || "Unassigned", font, 8.5, TABLE_COLUMNS[7].width - 12, 2),
    font,
    8.5,
    rgb(0.17, 0.25, 0.35),
  );
  columnX += TABLE_COLUMNS[7].width;

  drawSimpleLines(
    page,
    columnX + 6,
    topY,
    [
      `Next: ${formatDate(lead.next_followup_date)}`,
      `Last: ${formatDate(lead.last_followup_date)}`,
    ],
    font,
    8.5,
    rgb(0.17, 0.25, 0.35),
  );
}

function getRowHeight(lead: LeadWithAssignee, font: PDFFont, bold: PDFFont) {
  const leadName = lead.company_name || lead.customer_name || "Unnamed lead";
  const leadMeta = [
    lead.customer_name ? `Contact: ${lead.customer_name}` : null,
    `ID: ${lead.lead_id}`,
  ]
    .filter(Boolean)
    .join(" | ");
  const leadRequirement = compact(lead.requirement || "No requirement details available.", 140);

  const leadLineCount =
    fitTextLines(leadName, bold, 10, TABLE_COLUMNS[1].width - 12, 2).length +
    fitTextLines(leadMeta, font, 8.2, TABLE_COLUMNS[1].width - 12, 1).length +
    fitTextLines(leadRequirement, font, 8.4, TABLE_COLUMNS[1].width - 12, 2).length;
  const contactLineCount =
    fitTextLines(lead.email || "No email", font, 8.5, TABLE_COLUMNS[3].width - 12, 1).length +
    fitTextLines(lead.phone || "No phone", font, 8.5, TABLE_COLUMNS[3].width - 12, 1).length +
    fitTextLines(lead.location || "Location not set", font, 8.2, TABLE_COLUMNS[3].width - 12, 1).length;
  const statusLineCount = fitTextLines(lead.status, font, 8.4, TABLE_COLUMNS[5].width - 12, 2).length;
  const assignedLineCount = fitTextLines(
    lead.assigned_person_name || "Unassigned",
    font,
    8.5,
    TABLE_COLUMNS[7].width - 12,
    2,
  ).length;

  const maxLineCount = Math.max(leadLineCount, contactLineCount, statusLineCount, assignedLineCount, 2);

  return Math.max(58, maxLineCount * 11 + 18);
}

type TextLine = {
  text: string;
  font: PDFFont;
  size: number;
  color: ReturnType<typeof rgb>;
};

function drawTextLines(
  page: PDFPage,
  x: number,
  startY: number,
  lines: TextLine[],
) {
  let currentY = startY;

  lines.forEach((line) => {
    if (!line.text) {
      return;
    }

    page.drawText(line.text, {
      x,
      y: currentY,
      size: line.size,
      font: line.font,
      color: line.color,
    });
    currentY -= 11;
  });
}

function drawSimpleLines(
  page: PDFPage,
  x: number,
  startY: number,
  lines: string[],
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
) {
  let currentY = startY;

  lines.forEach((line) => {
    if (!line) {
      return;
    }

    page.drawText(line, {
      x,
      y: currentY,
      size,
      font,
      color,
    });
    currentY -= 11;
  });
}

function drawTag(
  page: PDFPage,
  x: number,
  y: number,
  label: string,
  colors: BadgeColors,
  font: PDFFont,
  maxWidth: number,
) {
  const originalText = label.toUpperCase();
  let fontSize = 8.5;
  let text = originalText;
  let textWidth = font.widthOfTextAtSize(text, fontSize);
  let tagWidth = textWidth + 18;

  while (tagWidth > maxWidth && fontSize > 7) {
    fontSize -= 0.4;
    textWidth = font.widthOfTextAtSize(text, fontSize);
    tagWidth = textWidth + 18;
  }

  if (tagWidth > maxWidth) {
    text = compact(originalText, Math.max(4, originalText.length - 2));
    textWidth = font.widthOfTextAtSize(text, fontSize);
    tagWidth = Math.min(maxWidth, textWidth + 18);
  }

  const safeTagWidth = Math.min(maxWidth, tagWidth);

  page.drawRectangle({
    x,
    y,
    width: safeTagWidth,
    height: 18,
    color: colors.background,
  });

  page.drawText(text, {
    x: x + Math.max(6, (safeTagWidth - textWidth) / 2),
    y: y + 5,
    size: fontSize,
    font,
    color: colors.text,
  });
}

function fitTextLines(text: string, font: PDFFont, size: number, maxWidth: number, maxLines: number) {
  if (!text) {
    return [];
  }

  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";
  let consumedWords = 0;

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;

    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      currentLine = candidate;
      consumedWords += 1;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    currentLine = word;
    consumedWords += 1;

    if (lines.length >= maxLines) {
      break;
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  if (consumedWords < words.length && lines.length > 0) {
    let truncated = lines[lines.length - 1] ?? "";
    while (truncated.length > 0 && font.widthOfTextAtSize(`${truncated}...`, size) > maxWidth) {
      truncated = truncated.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${truncated}...`;
  }

  return lines;
}

function compact(value: string, maxLength: number) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

function formatCommercialCellValue(lead: { currency: string | null; estimated_value: number | null }) {
  if (lead.estimated_value == null) {
    return "";
  }

  const formattedValue = lead.estimated_value.toLocaleString("en-IN");
  return [lead.currency, formattedValue].filter(Boolean).join(" ") || formattedValue;
}

function getSourceTagColors(source: string): BadgeColors {
  const label = getLeadSourceLabel(source);

  if (label === "Email") {
    return {
      background: rgb(0.89, 0.92, 1),
      text: rgb(0.23, 0.28, 0.84),
    };
  }

  if (label === "CMS") {
    return {
      background: rgb(0.98, 0.9, 0.95),
      text: rgb(0.69, 0.09, 0.37),
    };
  }

  if (label === "DashLoc") {
    return {
      background: rgb(0.81, 0.96, 0.98),
      text: rgb(0.05, 0.45, 0.56),
    };
  }

  if (label === "Meta") {
    return {
      background: rgb(0.88, 0.95, 1),
      text: rgb(0.02, 0.41, 0.63),
    };
  }

  if (label === "IndiaMART") {
    return {
      background: rgb(1, 0.95, 0.86),
      text: rgb(0.62, 0.39, 0.05),
    };
  }

  return {
    background: rgb(0.93, 0.95, 0.98),
    text: rgb(0.34, 0.41, 0.5),
  };
}

function getPriorityTagColors(priority: string): BadgeColors {
  if (priority === "Hot") {
    return {
      background: rgb(0.99, 0.91, 0.9),
      text: rgb(0.74, 0.17, 0.14),
    };
  }

  if (priority === "Warm") {
    return {
      background: rgb(1, 0.95, 0.86),
      text: rgb(0.62, 0.39, 0.05),
    };
  }

  return {
    background: rgb(0.91, 0.95, 0.98),
    text: rgb(0.19, 0.38, 0.53),
  };
}

async function readOptionalLogo() {
  try {
    return await readFile(path.join(process.cwd(), "public", "responsive-logo.png"));
  } catch {
    return null;
  }
}

function compareNullableDates(left: string | null, right: string | null) {
  if (!left && !right) {
    return 0;
  }

  if (!left) {
    return 1;
  }

  if (!right) {
    return -1;
  }

  return left.localeCompare(right);
}
