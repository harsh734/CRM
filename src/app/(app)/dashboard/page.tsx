import { DashboardAiBrief } from "@/components/dashboard-ai-brief";
import { DashboardCharts } from "@/components/dashboard-charts";
import Link from "next/link";

import { SourceBadge } from "@/components/source-badge";
import { StatusPill } from "@/components/status-pill";
import { StatCard } from "@/components/stat-card";
import { getLeadHomePath, requireUser } from "@/lib/auth";
import { ROLE_LABELS, getLeadSourceLabel } from "@/lib/constants";
import { getDashboardSnapshot } from "@/lib/data";
import type { AppRole, LeadScope } from "@/lib/types";
import { compactText, formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const snapshot = await getDashboardSnapshot(user);
  const experience = getDashboardExperience(
    user.role,
    user.leadScope,
    user.fullName,
    user.canImportIndiaMart,
  );
  const leadHomePath = getLeadHomePath(user.leadScope);
  const topSourceValue = snapshot.sourceWise[0]?.value ?? 1;
  const topStatusValue = snapshot.statusWise[0]?.value ?? 1;

  return (
    <div className="space-y-5">
      <section className="glass-panel-strong overflow-hidden rounded-[32px]">
        <div className="p-5 md:p-6 xl:p-7">
          <div className="flex flex-col justify-between gap-6 mb-8">
            <div>
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.3em] text-[#7f90aa]">
                {user.canImportIndiaMart ? "IndiaMART Importer" : ROLE_LABELS[user.role]}
              </p>
              <h1 className="mt-2 max-w-2xl text-[2rem] font-semibold tracking-[-0.06em] text-[#102452] sm:text-[2.4rem] xl:text-[2.8rem]">
                {experience.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#5e6f86] sm:text-[0.95rem]">
                {experience.subtitle}
              </p>
            </div>
          </div>

          {/* Modernized Metrics Grid - 4 + 3 layout */}
          <div className="space-y-4">
            {/* Row 1: 4 Main Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Live leads"
                value={snapshot.totalLeads}
                badge="Total"
                accentGradient="from-[#1b4e86] to-[#44a7ff]"
                detail="Across all sources"
              />
              <StatCard
                label="Hot pipeline"
                value={snapshot.hotLeads}
                badge="Priority"
                accentGradient="from-[#91601d] to-[#ffbf4d]"
                detail="High priority leads"
              />
              <StatCard
                label="Assigned leads"
                value={snapshot.assignedLeads}
                badge="Owned"
                accentGradient="from-[#264e74] to-[#6ac0ff]"
                detail="Currently assigned"
              />
              <StatCard
                label="Quotation sent"
                value={snapshot.quotationSentLeads}
                badge="Quotes"
                accentGradient="from-[#47349a] to-[#9d87ff]"
                detail="Awaiting response"
              />
            </div>

            {/* Row 2: 3 Secondary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                label="Follow-ups needed"
                value={snapshot.pendingFollowUps}
                badge="Urgent"
                accentGradient="from-[#8b3e4b] to-[#ef6f7f]"
                detail="Overdue actions"
              />
              <StatCard
                label="Active negotiations"
                value={snapshot.activeNegotiations}
                badge="Pipeline"
                accentGradient="from-[#a14018] to-[#ff9d63]"
                detail="In discussion"
              />
              <StatCard
                label="Today's leads"
                value={snapshot.todayLeads}
                badge="New"
                accentGradient="from-[#236d45] to-[#5dd69d]"
                detail="Received today"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Phase 2: Dashboard Charts */}
      <DashboardCharts
        statusWise={snapshot.statusWise}
        sourceWise={snapshot.sourceWise}
        applicationWise={snapshot.applicationWise}
      />

      {user.role === "super_admin" || user.role === "admin" ? <DashboardAiBrief /> : null}

      <section className="section-card">
        <div className="tracker-toolbar">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
              Recent lead movement
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Latest visible leads</h3>
          </div>
          <div className="ml-auto flex flex-wrap gap-3">
            <Link
              href={leadHomePath}
              className="inline-flex rounded-xl border border-white/60 bg-white/70 px-3 py-2 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)] hover:bg-white"
            >
              {experience.trackerLabel}
            </Link>
          </div>
          <span className="tracker-count-label">
            {snapshot.recentLeads.length} recent of {snapshot.totalLeads} total
          </span>
        </div>

        <div className="mt-4 space-y-3 lg:hidden">
          {snapshot.recentLeads.map((lead) => (
            <article
              key={lead.lead_id}
              className="rounded-2xl border border-white/70 bg-white/65 px-4 py-4 shadow-[0_12px_30px_rgba(13,27,42,0.05)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/leads/${lead.lead_id}`}
                    className="text-base font-semibold text-[var(--text-main)] transition hover:text-[var(--accent)]"
                  >
                    {lead.company_name || lead.customer_name || "Unnamed lead"}
                  </Link>
                  <p className="mt-1 text-xs leading-5 text-[var(--text-faint)]">
                    {compactText(lead.requirement, 96)}
                  </p>
                </div>
                <SourceBadge source={lead.source} />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <DashboardInfo label="Date" value={formatDate(lead.date_received)} />
                <DashboardInfo label="Status" value={<StatusPill value={lead.status} />} />
                <DashboardInfo label="Priority" value={<StatusPill value={lead.priority} variant="priority" />} />
                <DashboardInfo label="Follow-up" value={formatDate(lead.next_followup_date)} />
                <DashboardInfo label="Assigned" value={lead.assigned_person_name ?? "Unassigned"} />
              </div>
            </article>
          ))}
        </div>

        <div className="lead-table-wrap mt-4 hidden lg:block">
          <table className="lead-html-table min-w-full text-left text-sm">
            <thead>
              <tr>
                <th>Leads</th>
                <th>Date</th>
                <th>Source</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Follow-up</th>
                <th>Assigned person</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.recentLeads.map((lead) => (
                <tr key={lead.lead_id}>
                  <td>
                    <Link
                      href={`/leads/${lead.lead_id}`}
                      className="font-semibold text-[var(--text-main)] transition hover:text-[var(--accent)]"
                    >
                      {lead.company_name || lead.customer_name || "Unnamed lead"}
                    </Link>
                    <p className="mt-1 text-xs text-[var(--text-faint)]">
                      {compactText(lead.requirement, 72)}
                    </p>
                  </td>
                  <td className="text-[var(--text-subtle)]">{formatDate(lead.date_received)}</td>
                  <td>
                    <SourceBadge source={lead.source} />
                  </td>
                  <td>
                    <StatusPill value={lead.status} />
                  </td>
                  <td>
                    <StatusPill value={lead.priority} variant="priority" />
                  </td>
                  <td className="text-[var(--text-subtle)]">{formatDate(lead.next_followup_date)}</td>
                  <td className="text-[var(--text-subtle)]">
                    {lead.assigned_person_name ?? "Unassigned"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="section-card">
          <div className="tracker-toolbar">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Source mix</p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Inbound split</h3>
            </div>
            <span className="tracker-count-label">{snapshot.sourceWise.length} active sources</span>
          </div>
          <div className="mt-4 space-y-2">
            {snapshot.sourceWise.map((item) => (
              <div
                key={item.label}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/62 px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <SourceBadge source={item.label} />
                  <span className="text-sm font-medium text-[var(--text-main)]">{getLeadSourceLabel(item.label)}</span>
                </div>
                <span className="text-lg font-semibold text-[var(--text-main)]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="section-card">
          <div className="tracker-toolbar">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Status spread</p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Pipeline health</h3>
            </div>
            <span className="tracker-count-label">{snapshot.statusWise.length} active stages</span>
          </div>
          <div className="mt-4 space-y-2">
            {snapshot.statusWise.map((item) => (
              <div
                key={item.label}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/62 px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <StatusPill value={item.label as Parameters<typeof StatusPill>[0]["value"]} />
                  <span className="text-sm font-medium text-[var(--text-main)]">{item.label}</span>
                </div>
                <span className="text-lg font-semibold text-[var(--text-main)]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="section-card">
          <div className="tracker-toolbar">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
                Application mix
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Use-case coverage</h3>
            </div>
            <span className="tracker-count-label">{snapshot.applicationWise.length} tagged segments</span>
          </div>
          <div className="mt-4 space-y-2">
            {snapshot.applicationWise.length > 0 ? (
              snapshot.applicationWise.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/62 px-4 py-2.5"
                >
                  <span className="text-sm font-medium text-[var(--text-main)]">{item.label}</span>
                  <span className="text-lg font-semibold text-[var(--text-main)]">{item.value}</span>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/70 bg-white/72 px-4 py-4 text-sm text-[var(--text-subtle)]">
                Application tagging has not been added to visible leads yet.
              </div>
            )}
          </div>
        </div>

        <div className="section-card">
          <div className="tracker-toolbar">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">
                Negotiation board
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Commercial movement</h3>
            </div>
            <span className="tracker-count-label">{snapshot.negotiationWise.length} negotiation stages</span>
          </div>
          <div className="mt-4 space-y-2">
            {snapshot.negotiationWise.length > 0 ? (
              snapshot.negotiationWise.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/62 px-4 py-2.5"
                >
                  <span className="text-sm font-medium text-[var(--text-main)]">{item.label}</span>
                  <span className="text-lg font-semibold text-[var(--text-main)]">{item.value}</span>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/70 bg-white/72 px-4 py-4 text-sm text-[var(--text-subtle)]">
                Negotiation tracking will appear here after quotation workflow fields are used on leads.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function getDashboardExperience(
  role: AppRole,
  leadScope: LeadScope,
  fullName: string,
  canImportIndiaMart: boolean,
) {
  if (canImportIndiaMart && leadScope === "indiamart") {
    return {
      title: "IndiaMART Import Dashboard",
      subtitle: `Review IndiaMART pipeline activity as ${fullName}, import validated lead files, and monitor your own import batches.`,
      trackerLabel: "Open IndiaMART leads",
    };
  }

  if (role === "sales_user" && leadScope === "export") {
    return {
      title: "Export Sales Dashboard",
      subtitle: `Manage the international enquiry pipeline as ${fullName}, with assigned-lead updates and export follow-ups in focus.`,
      trackerLabel: "Open export leads",
    };
  }

  if (role === "sales_user") {
    return {
      title: "Sales Dashboard",
      subtitle: `View the full lead pipeline as ${fullName}, with follow-up planning and note updates kept in focus.`,
      trackerLabel: "Open lead tracker",
    };
  }

  if (role === "viewer") {
    return {
      title: "Viewer Dashboard",
      subtitle: "Monitor lead performance and pipeline activity in a read-only internal dashboard.",
      trackerLabel: "Open lead tracker",
    };
  }

    return {
      title: "Dashboard",
      subtitle: "Overview of your lead pipeline and recent activity.",
      trackerLabel: "Open lead tracker",
    };
}

function DashboardInfo({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/72 px-3 py-2.5 shadow-[0_10px_24px_rgba(13,27,42,0.05)]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">
        {label}
      </p>
      <div className="mt-1.5 text-sm font-medium text-[var(--text-main)]">{value}</div>
    </div>
  );
}

function DashboardStatTile({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant: "default" | "blue" | "red" | "yellow" | "green" | "indigo";
}) {
  const variants: Record<string, string> = {
    default: "text-[#0d1b2a]",
    blue: "text-[#084298]",
    red: "text-[#842029]",
    yellow: "text-[#856404]",
    green: "text-[#0f5132]",
    indigo: "text-[#3730a3]",
  };

  return (
    <div className="glass-panel rounded-2xl px-4 py-3 text-center">
      <div className={`text-[22px] font-extrabold ${variants[variant]}`}>{value}</div>
      <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#607085]">{label}</div>
    </div>
  );
}
