"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { SubmitButton } from "@/components/submit-button";
import { assignLeadStateAction } from "@/lib/actions/lead-actions";
import type { LeadWithAssignee } from "@/lib/types";

interface LeadAssignmentFormProps {
  lead: LeadWithAssignee;
  onSuccess?: () => void;
}

export function LeadAssignmentForm({
  lead,
  onSuccess,
}: LeadAssignmentFormProps) {
  const [state, action] = useActionState(assignLeadStateAction, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      onSuccess?.();
    }
  }, [onSuccess, router, state?.success]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="leadCode" value={lead.lead_id} />
      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor="assignedPersonName">
          Assigned person
        </label>
        <input
          id="assignedPersonName"
          name="assignedPersonName"
          defaultValue={lead.assigned_person_name ?? ""}
          className="field"
          placeholder="Type sales person name"
        />
      </div>

      {state?.error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <SubmitButton label="Save assignment" pendingLabel="Saving assignment..." />
    </form>
  );
}
