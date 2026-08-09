import { notFound } from "next/navigation";

import { LeadAssignmentForm } from "@/components/lead-assignment-form";
import { LeadUpdateForm } from "@/components/lead-update-form";
import { SourceBadge } from "@/components/source-badge";
import { StatusPill } from "@/components/status-pill";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { getLeadByCode } from "@/lib/data";
import type { AppRole } from "@/lib/types";
import { compactText, formatDate, formatDateTime } from "@/lib/utils";

interface LeadDetailPageProps {
  params: Promise<{ leadId: string }>;
}

export default async function LeadDetailPage({ params }: LeadDetailPageProps) {
  const user = await requireUser();
  const { leadId } = await params;
  const lead = await getLeadByCode(user, leadId);

  if (!lead) {
    notFound();
  }

  const canAssign = user.role === "super_admin" || user.role === "admin";
  const leadEditScope = user.role === "viewer" ? "read_only" : user.role === "sales_user" ? "followup_only" : "full";
  const experience = getLeadDetailExperience(user.role, user.fullName);

  return (
    <div className="space-y-4">
      <section className="border-b border-[#e5e8ef] pb-3">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.3em] text-[#7f90aa]">
          {ROLE_LABELS[user.role]}
        </p>
        <h1 className="mt-1 text-[1.95rem] font-semibold tracking-[-0.04em] text-[#1b2f68]">
          {experience.title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#66748b]">{experience.subtitle}</p>
      </section>

      <section className="section-card">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--text-faint)]">
              {lead.lead_id}
            </p>
            <h2 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.03em] text-[var(--text-main)]">
              {lead.company_name || lead.customer_name || "Lead detail"}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-subtle)]">
              {compactText(lead.requirement, 240)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusPill value={lead.status} />
            <StatusPill value={lead.priority} variant="priority" />
            <span className="inline-flex rounded-md border border-[#dbe4ef] bg-[#f6f9fd] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5f7288]">
              {experience.accessLabel}
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <DetailTile label="Customer" value={lead.customer_name || "Not provided"} />
          <DetailTile label="Email" value={lead.email || "Not provided"} />
          <DetailTile label="Phone" value={lead.phone || "Not provided"} />
          <DetailTile label="Country" value={lead.country || "Not provided"} />
          <DetailTile label="State / Province / Region" value={lead.region || "Not provided"} />
          <DetailTile label="City" value={lead.city || "Not provided"} />
          <DetailTile label="Address" value={lead.location || "Not provided"} />
          <DetailTile label="Source" value={<SourceBadge source={lead.source} />} />
          <DetailTile label="Application" value={lead.application_segment || "Not set"} />
          <DetailTile label="Product interest" value={lead.product_interest || "Not provided"} />
          <DetailTile label="Date received" value={formatDate(lead.date_received)} />
          <DetailTile label="Assigned person" value={lead.assigned_person_name || "Unassigned"} />
        </div>
      </section>

      <section className="section-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
          Commercial and quotation snapshot
        </p>
        <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">
          Application, quotation workflow, negotiation, and commercial follow-through
        </h3>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <DetailTile label="Quotation sent" value={lead.quotation_sent ? "Yes" : "No"} />
          <DetailTile label="Quoted / estimated value" value={formatCommercialValue(lead)} />
          <DetailTile label="Pricing basis" value={lead.pricing_basis || "Not set"} />
          <DetailTile label="Quoted rate" value={lead.quoted_rate || "Not set"} />
          <DetailTile label="Sample status" value={lead.sample_status || "Not set"} />
          <DetailTile label="Quotation number" value={lead.quotation_number || "Not set"} />
          <DetailTile label="Quotation shared by" value={lead.quotation_shared_by || "Not set"} />
          <DetailTile label="Quotation date" value={formatDate(lead.quotation_date)} />
          <DetailTile label="Quotation revision" value={lead.quotation_revision || "Not set"} />
          <DetailTile label="Negotiation status" value={lead.negotiation_status || "Not set"} />
          <DetailTile label="Competitor reference" value={lead.competitor_reference || "Not set"} />
          <DetailTile label="Payment terms" value={lead.payment_terms || "Not set"} />
          <DetailTile label="Expected closing" value={formatDate(lead.expected_closing_date)} />
          <DetailTile label="Expected dispatch" value={formatDate(lead.expected_dispatch_date)} />
          <DetailTile label="Outcome reason" value={lead.outcome_reason || "Not set"} />
          <DetailTile label="Commercial notes" value={lead.commercial_notes || "Not set"} />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="section-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Lead workflow</p>
          <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">
            {leadEditScope === "full"
              ? "Update status and follow-ups"
              : leadEditScope === "followup_only"
                ? "Update status, priority, follow-up, and notes"
                : "Read-only lead workflow"}
          </h3>
          <div className="mt-4">
            <LeadUpdateForm lead={lead} editScope={leadEditScope} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="section-card">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Timeline</p>
            <div className="mt-4 space-y-2 text-sm text-[var(--text-subtle)]">
              <p>Created: {formatDateTime(lead.created_at)}</p>
              <p>Last updated: {formatDateTime(lead.updated_at)}</p>
              <p>Last follow-up: {formatDate(lead.last_followup_date)}</p>
              <p>Next follow-up: {formatDate(lead.next_followup_date)}</p>
            </div>
          </div>

          {canAssign ? (
            <div className="section-card">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Assignment</p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Route this lead</h3>
              <div className="mt-4">
                <LeadAssignmentForm lead={lead} />
              </div>
            </div>
          ) : user.role === "viewer" ? (
            <div className="section-card">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Access</p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Viewer mode</h3>
              <div className="mt-4 rounded-lg bg-[#f7faff] px-4 py-4 text-sm leading-6 text-[#55697f]">
                Viewer accounts can review the full lead record, timeline, and follow-up dates, but cannot update
                status, notes, priority, or assignment.
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function DetailTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[#f8f9fc] px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-faint)]">{label}</p>
      <div className="mt-1.5 text-sm font-medium leading-6 text-[var(--text-main)]">{value}</div>
    </div>
  );
}

function getLeadDetailExperience(role: AppRole, fullName: string) {
  if (role === "sales_user") {
    return {
      title: "Lead Detail",
      subtitle: `Review the full lead record as ${fullName}, with status, priority, and follow-up updates enabled.`,
      accessLabel: "Lead updater",
    };
  }

  if (role === "viewer") {
    return {
      title: "Lead Detail View",
      subtitle: "Review the full lead record in read-only mode for monitoring, reference, and reporting visibility.",
      accessLabel: "Read only access",
    };
  }

  return {
    title: "Lead Detail",
    subtitle: "Full operational lead record with status management, assignment control, and timeline visibility.",
    accessLabel: "Full operational access",
  };
}

function formatCommercialValue(lead: {
  currency: string | null;
  estimated_value: number | null;
}) {
  if (lead.estimated_value == null) {
    return "Not set";
  }

  const formattedValue = lead.estimated_value.toLocaleString("en-IN");
  return [lead.currency, formattedValue].filter(Boolean).join(" ") || formattedValue;
}
