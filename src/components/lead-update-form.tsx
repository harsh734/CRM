"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

import { CommercialLeadFields } from "@/components/commercial-lead-fields";
import { updateLeadAction } from "@/lib/actions/lead-actions";
import { EXPORT_LEAD_SOURCE, LEAD_PRIORITIES, LEAD_STATUSES, normalizeLeadSource } from "@/lib/constants";
import { SubmitButton } from "@/components/submit-button";
import { ExportLeadFields } from "@/components/export-lead-fields";
import { GeographyFields } from "@/components/geography-fields";
import { leadHasCommercialTrackingData, shouldUnlockCommercialTracking } from "@/lib/commercial-tracking";
import type { LeadWithAssignee } from "@/lib/types";

type LeadEditScope = "full" | "followup_only" | "read_only";

interface LeadUpdateFormProps {
  allowExportCommercialEdit?: boolean;
  lead: LeadWithAssignee;
  editScope?: LeadEditScope;
  onSuccess?: () => void;
  compact?: boolean;
}

export function LeadUpdateForm({
  allowExportCommercialEdit = false,
  lead,
  editScope = "full",
  onSuccess,
  compact = false,
}: LeadUpdateFormProps) {
  const [state, action] = useActionState(updateLeadAction, undefined);
  const router = useRouter();
  const canEdit = editScope !== "read_only";
  const canEditStatus = canEdit;
  const canEditPriority = canEdit;
  const canEditGeography = editScope === "full" || allowExportCommercialEdit;
  const [statusValue, setStatusValue] = useState(lead.status);
  const hasCommercialTrackingData = leadHasCommercialTrackingData(lead);
  const isCommercialUnlocked = shouldUnlockCommercialTracking(statusValue, lead.quotation_sent);
  const [savedCommercialVisible, setSavedCommercialVisible] = useState(false);
  const showCommercialTracking = isCommercialUnlocked || (hasCommercialTrackingData && savedCommercialVisible);
  const [commercialExpanded, setCommercialExpanded] = useState(isCommercialUnlocked);

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      onSuccess?.();
    }
  }, [onSuccess, router, state?.success]);

  return (
    <form action={action} className={`grid gap-4 ${compact ? "md:grid-cols-2" : "lg:grid-cols-2"}`}>
      <input type="hidden" name="leadCode" value={lead.lead_id} />
      <input
        type="hidden"
        name="commercial_tracking_visible"
        value={showCommercialTracking && commercialExpanded ? "true" : "false"}
      />

      {canEditGeography ? (
        <GeographyFields
          defaultAddress={lead.location}
          defaultCity={lead.city}
          defaultCountry={lead.country}
          defaultCountryCode={lead.country_code}
          defaultRegion={lead.region}
          defaultRegionCode={lead.region_code}
        />
      ) : null}

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="status">
          Status
        </label>
        <select
          id="status"
          name="status"
          className="field"
          defaultValue={lead.status}
          disabled={!canEditStatus}
          onChange={(event) => {
            const nextStatus = event.target.value as typeof lead.status;
            const nextCommercialUnlocked = shouldUnlockCommercialTracking(nextStatus, lead.quotation_sent);

            setStatusValue(nextStatus);

            if (nextCommercialUnlocked) {
              setCommercialExpanded(true);
            } else if (!hasCommercialTrackingData || !savedCommercialVisible) {
              setCommercialExpanded(false);
            }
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
        <select id="priority" name="priority" className="field" defaultValue={lead.priority} disabled={!canEditPriority}>
          {LEAD_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="last_followup_date">
          Last follow-up
        </label>
        <input
          id="last_followup_date"
          name="last_followup_date"
          type="date"
          className="field"
          defaultValue={lead.last_followup_date ?? ""}
          disabled={!canEdit}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="next_followup_date">
          Next follow-up
        </label>
        <input
          id="next_followup_date"
          name="next_followup_date"
          type="date"
          className="field"
          defaultValue={lead.next_followup_date ?? ""}
          disabled={!canEdit}
        />
      </div>

      <div className="space-y-2 md:col-span-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          className="field min-h-32"
          defaultValue={lead.notes ?? ""}
          disabled={!canEdit}
        />
      </div>

      {showCommercialTracking && (editScope === "full" || allowExportCommercialEdit) ? (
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
                Open this section to review quotation, pricing, negotiation, and commercial outcome details.
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d8e1ee] bg-[#f8fbff] text-[#18315b]">
              <ChevronDown className={`h-5 w-5 transition ${commercialExpanded ? "rotate-180" : ""}`} />
            </span>
          </button>

          {commercialExpanded ? (
            <div className="border-t border-[#e5ebf4] px-5 py-5">
              <CommercialLeadFields
                currentStatus={statusValue}
                disabled={!canEdit}
                lead={lead}
                showHeader={false}
              />
              {normalizeLeadSource(lead.source) === EXPORT_LEAD_SOURCE ? (
                <ExportLeadFields lead={lead} />
              ) : null}
            </div>
          ) : null}
        </div>
      ) : editScope === "full" || allowExportCommercialEdit ? (
        <div className="md:col-span-2 rounded-lg border border-dashed border-[#d7dfeb] bg-[#f8fbff] px-4 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637795]">
            Commercial tracking
          </p>
          <p className="mt-2 text-sm leading-6 text-[#66748b]">
            This section stays locked until the lead reaches <strong>Requirement Confirmed</strong> or a later stage.
          </p>
          {hasCommercialTrackingData ? (
            <button
              type="button"
              onClick={() => {
                setSavedCommercialVisible(true);
                setCommercialExpanded(true);
              }}
              className="mt-3 inline-flex rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)]"
            >
              Show saved commercial tracking
            </button>
          ) : null}
        </div>
      ) : null}

      {state?.error ? <p className="md:col-span-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p> : null}
      {state?.success ? <p className="md:col-span-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{state.success}</p> : null}
      {editScope === "followup_only" ? (
        <p className="md:col-span-2 rounded-2xl bg-[#f7faff] px-4 py-3 text-sm text-[#55697f]">
          Sales users can update status, priority, follow-up dates, and notes, while assignment stays locked.
        </p>
      ) : null}

      {canEdit ? (
        <div className="md:col-span-2">
          <SubmitButton label="Update lead" pendingLabel="Updating lead..." />
        </div>
      ) : (
        <p className="md:col-span-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
          Your role can view this lead, but you do not have permission to edit it.
        </p>
      )}
    </form>
  );
}
