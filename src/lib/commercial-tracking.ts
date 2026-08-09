import type { LeadStatus, LeadWithAssignee } from "@/lib/types";

const COMMERCIAL_UNLOCK_STATUSES = new Set<LeadStatus>([
  "Requirement Confirmed",
  "Quotation Sent",
  "Won",
  "Lost",
  "Closed",
]);

export function shouldUnlockCommercialTracking(status: LeadStatus, quotationSent = false) {
  return quotationSent || COMMERCIAL_UNLOCK_STATUSES.has(status);
}

export function isQuotationSentStatus(status: LeadStatus) {
  return status === "Quotation Sent";
}

export function leadHasCommercialTrackingData(lead: LeadWithAssignee) {
  return Boolean(
    lead.application_segment ||
      lead.quotation_sent ||
      lead.currency ||
      lead.estimated_value != null ||
      lead.pricing_basis ||
      lead.quoted_rate ||
      lead.quotation_shared_by ||
      lead.quotation_revision ||
      lead.negotiation_status ||
      lead.competitor_reference ||
      lead.sample_status ||
      lead.quotation_number ||
      lead.quotation_date ||
      lead.payment_terms ||
      lead.expected_closing_date ||
      lead.expected_dispatch_date ||
      lead.outcome_reason ||
      lead.commercial_notes,
  );
}
