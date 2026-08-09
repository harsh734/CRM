"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

import { CommercialLeadFields } from "@/components/commercial-lead-fields";
import { SubmitButton } from "@/components/submit-button";
import { ExportLeadFields } from "@/components/export-lead-fields";
import { GeographyFields } from "@/components/geography-fields";
import { createLeadAction } from "@/lib/actions/lead-actions";
import {
  EXPORT_LEAD_SOURCE,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  getLeadSourceOptionLabel,
} from "@/lib/constants";
import { shouldUnlockCommercialTracking } from "@/lib/commercial-tracking";

interface CreateLeadFormProps {
  allowedSources?: readonly string[];
  canAssign: boolean;
  fixedSource?: string;
  onSuccess?: () => void;
  compact?: boolean;
  selfAssignTo?: string;
}

export function CreateLeadForm({
  allowedSources = LEAD_SOURCES,
  canAssign,
  fixedSource,
  onSuccess,
  compact = false,
  selfAssignTo,
}: CreateLeadFormProps) {
  const [state, action] = useActionState(createLeadAction, undefined);
  const router = useRouter();
  const isExportLead = fixedSource === EXPORT_LEAD_SOURCE;
  const [statusValue, setStatusValue] = useState<(typeof LEAD_STATUSES)[number]>(LEAD_STATUSES[0]);
  const showCommercialTracking = isExportLead || shouldUnlockCommercialTracking(statusValue);
  const [commercialExpanded, setCommercialExpanded] = useState(showCommercialTracking);

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      onSuccess?.();
    }
  }, [onSuccess, router, state?.success]);

  return (
    <form action={action} className={`grid gap-4 ${compact ? "md:grid-cols-2" : "xl:grid-cols-2"}`}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="date_received">
          Date received
        </label>
        <input id="date_received" name="date_received" type="date" className="field" required />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="source">
          Source
        </label>
        {fixedSource ? (
          <>
            <input type="hidden" name="source" value={fixedSource} />
            <div className="field flex min-h-[42px] items-center bg-[#f8f9fc] font-medium text-[var(--text-main)]">
              {fixedSource}
            </div>
          </>
        ) : (
          <select id="source" name="source" className="field" defaultValue={allowedSources[0]} required>
            {allowedSources.map((source) => (
              <option key={source} value={source}>
                {getLeadSourceOptionLabel(source)}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="customer_name">
          Customer name
        </label>
        <input id="customer_name" name="customer_name" className="field" placeholder="Contact person" />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="company_name">
          Company name
        </label>
        <input id="company_name" name="company_name" className="field" placeholder="Company" />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" className="field" placeholder="customer@company.com" />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="phone">
          Phone
        </label>
        <input id="phone" name="phone" className="field" placeholder="+91..." />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="product_interest">
          Product interest
        </label>
        <input
          id="product_interest"
          name="product_interest"
          className="field"
          placeholder="Laminates, specialty film, packaging..."
        />
      </div>

      <div className="space-y-2 md:col-span-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="requirement">
          Requirement
        </label>
        <textarea
          id="requirement"
          name="requirement"
          className="field min-h-28"
          placeholder="Capture the enquiry details"
        />
      </div>

      <GeographyFields
        defaultCountry={isExportLead ? null : "India"}
        defaultCountryCode={isExportLead ? null : "IN"}
        required
      />

      {canAssign ? (
        <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="assigned_person_name">
            Assigned person
          </label>
          <input
            id="assigned_person_name"
            name="assigned_person_name"
            className="field"
            placeholder="Type sales person name"
          />
        </div>
      ) : selfAssignTo ? (
        <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--text-subtle)]">Assigned person</label>
          <input type="hidden" name="assigned_person_name" value={selfAssignTo} />
          <div className="field flex min-h-[42px] items-center bg-[#f8f9fc] font-medium text-[var(--text-main)]">
            {selfAssignTo} (you)
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:col-span-2 sm:grid-cols-3">
        <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            name="status"
            className="field"
            defaultValue={LEAD_STATUSES[0]}
            onChange={(event) => {
              const nextStatus = event.target.value as (typeof LEAD_STATUSES)[number];
              const nextShowCommercialTracking =
                isExportLead || shouldUnlockCommercialTracking(nextStatus);

              setStatusValue(nextStatus);

              setCommercialExpanded(nextShowCommercialTracking);
            }}
          >
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="priority">
            Priority
          </label>
          <select id="priority" name="priority" className="field" defaultValue={LEAD_PRIORITIES[1]}>
            {LEAD_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="next_followup_date">
            Next follow-up
          </label>
          <input id="next_followup_date" name="next_followup_date" type="date" className="field" />
        </div>
      </div>

      <div className="space-y-2 md:col-span-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" className="field min-h-24" placeholder="Internal notes or context" />
      </div>

      {showCommercialTracking ? (
        <div className="md:col-span-2 rounded-[24px] border border-[#d8e1ee] bg-white/95 shadow-[0_18px_45px_rgba(15,35,70,0.06)]">
          <button
            type="button"
            onClick={() => setCommercialExpanded((current) => !current)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            aria-expanded={commercialExpanded}
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637795]">
                Commercial tracking
              </p>
              <p className="mt-1 text-sm leading-6 text-[#66748b]">
                Open this section to capture quotation, pricing, value, and commercial follow-through.
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d8e1ee] bg-[#f8fbff] text-[#18315b]">
              <ChevronDown className={`h-5 w-5 transition ${commercialExpanded ? "rotate-180" : ""}`} />
            </span>
          </button>

          {commercialExpanded ? (
            <div className="border-t border-[#e5ebf4] px-5 py-5">
              <CommercialLeadFields currentStatus={statusValue} showHeader={false} />
              {fixedSource === EXPORT_LEAD_SOURCE ? <ExportLeadFields /> : null}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="md:col-span-2 rounded-lg border border-dashed border-[#d7dfeb] bg-[#f8fbff] px-4 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637795]">
            Commercial tracking
          </p>
          <p className="mt-2 text-sm leading-6 text-[#66748b]">
            Commercial tracking unlocks only after <strong>Requirement Confirmed</strong> or a later stage.
          </p>
        </div>
      )}

      {state?.error ? (
        <p className="md:col-span-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p className="md:col-span-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <div className="md:col-span-2">
        <SubmitButton label="Create lead" pendingLabel="Creating lead..." />
      </div>
    </form>
  );
}
