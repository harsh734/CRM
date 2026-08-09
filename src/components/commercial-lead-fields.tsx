"use client";

import {
  APPLICATION_SEGMENTS,
  LEAD_SAMPLE_STATUSES,
  QUOTATION_NEGOTIATION_STATUSES,
} from "@/lib/constants";
import { isQuotationSentStatus } from "@/lib/commercial-tracking";
import type { LeadWithAssignee } from "@/lib/types";

interface CommercialLeadFieldsProps {
  currentStatus?: LeadWithAssignee["status"];
  disabled?: boolean;
  lead?: LeadWithAssignee;
  showHeader?: boolean;
}

export function CommercialLeadFields({
  currentStatus,
  disabled = false,
  lead,
  showHeader = true,
}: CommercialLeadFieldsProps) {
  const quotationSentLocked = currentStatus ? isQuotationSentStatus(currentStatus) : false;

  return (
    <fieldset className="grid gap-4 md:col-span-2 md:grid-cols-2" disabled={disabled}>
      {showHeader ? (
        <div className="md:col-span-2 rounded-lg border border-[#dbe4ef] bg-[#f7faff] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637795]">
            Commercial tracking
          </p>
          <p className="mt-1 text-xs leading-5 text-[#66748b]">
            Record the application type, quotation workflow, value, negotiation position, and follow-through details.
          </p>
        </div>
      ) : null}

      <Field label="Application" name="application_segment">
        <select id="application_segment" name="application_segment" className="field" defaultValue={lead?.application_segment ?? ""}>
          <option value="">Select application</option>
          {APPLICATION_SEGMENTS.map((segment) => (
            <option key={segment} value={segment}>
              {segment}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Quotation sent" name="quotation_sent">
        {quotationSentLocked ? (
          <>
            <input type="hidden" name="quotation_sent" value="true" />
            <div className="field flex min-h-[42px] items-center bg-[#f8f9fc] font-medium text-[var(--text-main)]">
              Yes
            </div>
            <p className="text-xs leading-5 text-[#66748b]">
              Automatically marked yes because the lead status is <strong>Quotation Sent</strong>.
            </p>
          </>
        ) : (
          <select
            id="quotation_sent"
            name="quotation_sent"
            className="field"
            defaultValue={lead?.quotation_sent ? "true" : "false"}
          >
            <option value="false">No</option>
            <option value="true">Yes</option>
          </select>
        )}
      </Field>

      <Field label="Currency" name="currency">
        <input id="currency" name="currency" className="field" defaultValue={lead?.currency ?? ""} maxLength={3} placeholder="INR / USD" />
      </Field>

      <Field label="Quoted / estimated value" name="estimated_value">
        <input
          id="estimated_value"
          name="estimated_value"
          className="field"
          type="number"
          min="0"
          step="0.01"
          defaultValue={lead?.estimated_value ?? ""}
          placeholder="Commercial value"
        />
      </Field>

      <Field label="Pricing basis" name="pricing_basis">
        <input
          id="pricing_basis"
          name="pricing_basis"
          className="field"
          defaultValue={lead?.pricing_basis ?? ""}
          placeholder="Per sq ft, per sqm, lump sum..."
        />
      </Field>

      <Field label="Quoted rate" name="quoted_rate">
        <input
          id="quoted_rate"
          name="quoted_rate"
          className="field"
          defaultValue={lead?.quoted_rate ?? ""}
          placeholder="Rs 72 / sq ft, USD 18 / sqm..."
        />
      </Field>

      <Field label="Sample status" name="sample_status">
        <select id="sample_status" name="sample_status" className="field" defaultValue={lead?.sample_status ?? ""}>
          <option value="">Select sample status</option>
          {LEAD_SAMPLE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Quotation number" name="quotation_number">
        <input id="quotation_number" name="quotation_number" className="field" defaultValue={lead?.quotation_number ?? ""} placeholder="Quotation reference" />
      </Field>

      <Field label="Quotation shared by" name="quotation_shared_by">
        <input
          id="quotation_shared_by"
          name="quotation_shared_by"
          className="field"
          defaultValue={lead?.quotation_shared_by ?? ""}
          placeholder="Sales person / manager name"
        />
      </Field>

      <Field label="Quotation date" name="quotation_date">
        <input id="quotation_date" name="quotation_date" className="field" type="date" defaultValue={lead?.quotation_date ?? ""} />
      </Field>

      <Field label="Quotation revision" name="quotation_revision">
        <input
          id="quotation_revision"
          name="quotation_revision"
          className="field"
          defaultValue={lead?.quotation_revision ?? ""}
          placeholder="Rev 1, Rev 2..."
        />
      </Field>

      <Field label="Negotiation status" name="negotiation_status">
        <select id="negotiation_status" name="negotiation_status" className="field" defaultValue={lead?.negotiation_status ?? ""}>
          <option value="">Select negotiation status</option>
          {QUOTATION_NEGOTIATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Competitor reference" name="competitor_reference">
        <input
          id="competitor_reference"
          name="competitor_reference"
          className="field"
          defaultValue={lead?.competitor_reference ?? ""}
          placeholder="Competing brand or quote reference"
        />
      </Field>

      <Field label="Payment terms" name="payment_terms">
        <input id="payment_terms" name="payment_terms" className="field" defaultValue={lead?.payment_terms ?? ""} placeholder="Advance, LC, credit terms..." />
      </Field>

      <Field label="Expected closing" name="expected_closing_date">
        <input id="expected_closing_date" name="expected_closing_date" className="field" type="date" defaultValue={lead?.expected_closing_date ?? ""} />
      </Field>

      <Field label="Expected dispatch" name="expected_dispatch_date">
        <input id="expected_dispatch_date" name="expected_dispatch_date" className="field" type="date" defaultValue={lead?.expected_dispatch_date ?? ""} />
      </Field>

      <Field label="Outcome reason" name="outcome_reason">
        <textarea
          id="outcome_reason"
          name="outcome_reason"
          className="field min-h-28"
          defaultValue={lead?.outcome_reason ?? ""}
          placeholder="Why this lead was won, lost, or closed..."
        />
      </Field>

      <Field label="Commercial notes" name="commercial_notes">
        <textarea
          id="commercial_notes"
          name="commercial_notes"
          className="field min-h-28"
          defaultValue={lead?.commercial_notes ?? ""}
          placeholder="What price was shared, what changed, and what happened commercially..."
        />
      </Field>
    </fieldset>
  );
}

function Field({ label, name, children }: { label: string; name: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor={name}>
        {label}
      </label>
      {children}
    </div>
  );
}
