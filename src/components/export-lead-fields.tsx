"use client";

import { EXPORT_SUB_SOURCES } from "@/lib/constants";
import type { LeadWithAssignee } from "@/lib/types";

interface ExportLeadFieldsProps {
  disabled?: boolean;
  lead?: LeadWithAssignee;
}

export function ExportLeadFields({ disabled = false, lead }: ExportLeadFieldsProps) {
  return (
    <fieldset className="grid gap-4 md:col-span-2 md:grid-cols-2" disabled={disabled}>
      <div className="md:col-span-2 rounded-lg border border-[#dbe4ef] bg-[#f7faff] px-4 py-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#637795]">
          Export enquiry details
        </p>
        <p className="mt-1 text-xs leading-5 text-[#66748b]">
          Record the international market, enquiry channel, quantity, and shipment context.
        </p>
      </div>

      <Field label="Sub-source" name="export_sub_source">
        <select
          id="export_sub_source"
          name="export_sub_source"
          className="field"
          defaultValue={lead?.export_sub_source ?? ""}
        >
          <option value="">Select export channel</option>
          {EXPORT_SUB_SOURCES.map((source) => (
            <option key={source} value={source}>{source}</option>
          ))}
        </select>
      </Field>

      <Field label="Other sub-source" name="export_sub_source_other">
        <input
          id="export_sub_source_other"
          name="export_sub_source_other"
          className="field"
          defaultValue={lead?.export_sub_source_other ?? ""}
          placeholder="Complete only when Other is selected"
        />
      </Field>

      <Field label="Quantity" name="quantity">
        <input id="quantity" name="quantity" className="field" defaultValue={lead?.quantity ?? ""} placeholder="Required quantity" />
      </Field>

      <Field label="Quantity unit" name="quantity_unit">
        <input id="quantity_unit" name="quantity_unit" className="field" defaultValue={lead?.quantity_unit ?? ""} placeholder="sqm, rolls, containers..." />
      </Field>

      <Field label="Destination port" name="destination_port">
        <input id="destination_port" name="destination_port" className="field" defaultValue={lead?.destination_port ?? ""} placeholder="Port of discharge" />
      </Field>

      <Field label="Incoterm" name="incoterm">
        <input id="incoterm" name="incoterm" className="field" defaultValue={lead?.incoterm ?? ""} placeholder="FOB, CIF, EXW..." />
      </Field>

    </fieldset>
  );
}

function Field({ label, name, children }: { label: string; name: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-[var(--text-subtle)]" htmlFor={name}>{label}</label>
      {children}
    </div>
  );
}
