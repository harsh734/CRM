"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { CreateLeadForm } from "@/components/create-lead-form";
import { FavoriteLeadButton } from "@/components/favorite-lead-button";
import { LeadAssignmentForm } from "@/components/lead-assignment-form";
import { LeadUpdateForm } from "@/components/lead-update-form";
import { SourceBadge } from "@/components/source-badge";
import { StatusPill } from "@/components/status-pill";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  ROLE_LABELS,
  getLeadSourceLabel,
  getLeadSourceOptionLabel,
  isTerminalLeadStatus,
  normalizeLeadSource,
} from "@/lib/constants";
import type { AppRole, LeadScope, LeadWithAssignee } from "@/lib/types";
import { compactText, formatDate } from "@/lib/utils";

interface LeadTrackerBoardProps {
  allowCreateLead?: boolean;
  allowedSources?: readonly string[];
  createLeadSource?: string;
  exportExcelHref?: string;
  exportPdfHref?: string;
  initialPage?: number;
  initialPageSize?: number;
  leads: LeadWithAssignee[];
  userName: string;
  userLeadScope: LeadScope;
  userRole: AppRole;
  lockedSourceLabel?: string;
  subtitleOverride?: string;
  titleOverride?: string;
  registerVariant?: "standard" | "dashloc" | "indiamart" | "export";
}

export function LeadTrackerBoard({
  allowCreateLead,
  allowedSources = LEAD_SOURCES,
  createLeadSource,
  exportExcelHref = "/api/exports/leads/excel",
  exportPdfHref = "/api/exports/leads/pdf",
  initialPage = 1,
  initialPageSize = 30,
  leads,
  lockedSourceLabel,
  subtitleOverride,
  titleOverride,
  registerVariant = "standard",
  userName,
  userLeadScope,
  userRole,
}: LeadTrackerBoardProps) {
  const pathname = usePathname();
  const canAssign = userRole === "super_admin" || userRole === "admin";
  const isExportSalesUser =
    userRole === "sales_user" && userLeadScope === "export" && registerVariant === "export";
  const canCreateLead =
    allowCreateLead ?? (userRole === "super_admin" || userRole === "admin" || isExportSalesUser);
  const leadEditScope = userRole === "viewer" ? "read_only" : userRole === "sales_user" ? "followup_only" : "full";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [exportSubSourceFilter, setExportSubSourceFilter] = useState("All");
  const [countryFilter, setCountryFilter] = useState("All");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showAssignedOnly, setShowAssignedOnly] = useState(false);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [pageSize, setPageSize] = useState(normalizePageSize(initialPageSize));
  const [selectedLead, setSelectedLead] = useState<LeadWithAssignee | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const normalizedUserName = userName.trim().toLowerCase();
  const userAssignmentLabels = getUserAssignmentLabels(userName);

  const sourceCounts = leads.reduce<Record<string, number>>((accumulator, lead) => {
    const source = normalizeLeadSource(lead.source);
    accumulator[source] = (accumulator[source] ?? 0) + 1;
    return accumulator;
  }, {});

  const statusCounts = leads.reduce<Record<string, number>>((accumulator, lead) => {
    accumulator[lead.status] = (accumulator[lead.status] ?? 0) + 1;
    return accumulator;
  }, {});

  const sourceOptions = Array.from(
    new Set([...allowedSources, ...leads.map((lead) => lead.source)].map(getLeadSourceLabel)),
  );
  const exportSubSourceOptions = Array.from(
    new Set(leads.map((lead) => lead.export_sub_source).filter((value) => value !== null)),
  ).sort();
  const countryOptions = Array.from(
    new Set(leads.map((lead) => lead.country).filter((value): value is string => Boolean(value))),
  ).sort();
  const summary = getRoleSummary(userRole, userName, titleOverride, subtitleOverride);
  const pendingLeads = leads.filter((lead) => !isTerminalLeadStatus(lead.status)).length;
  const dueFollowUps = leads.filter(
    (lead) => Boolean(lead.next_followup_date) && !isTerminalLeadStatus(lead.status),
  ).length;
  const favoriteCount = leads.filter((lead) => lead.is_favorite).length;
  const assignedToMeCount = leads.filter(
    (lead) => isLeadAssignedToUser(lead.assigned_person_name, normalizedUserName, userAssignmentLabels),
  ).length;

  const filteredLeads = leads.filter((lead) => {
    if (userRole === "super_admin" && showFavoritesOnly && !lead.is_favorite) {
      return false;
    }

    if (userRole === "sales_user" && showAssignedOnly) {
      if (!isLeadAssignedToUser(lead.assigned_person_name, normalizedUserName, userAssignmentLabels)) {
        return false;
      }
    }

    if (statusFilter !== "All" && lead.status !== statusFilter) {
      return false;
    }

    if (sourceFilter !== "All" && getLeadSourceLabel(lead.source) !== sourceFilter) {
      return false;
    }

    if (exportSubSourceFilter !== "All" && lead.export_sub_source !== exportSubSourceFilter) {
      return false;
    }

    if (countryFilter !== "All" && lead.country !== countryFilter) {
      return false;
    }

    if (!search.trim()) {
      return true;
    }

    const haystack = [
      lead.lead_id,
      lead.customer_name,
      lead.company_name,
      lead.email,
      lead.phone,
      lead.requirement,
      lead.notes,
      lead.assigned_person_name,
      lead.export_sub_source,
      lead.export_sub_source_other,
      lead.country,
      lead.region,
      lead.city,
      lead.location,
      lead.destination_port,
      lead.application_segment,
      lead.pricing_basis,
      lead.quoted_rate,
      lead.quotation_shared_by,
      lead.quotation_revision,
      lead.negotiation_status,
      lead.competitor_reference,
      lead.sample_status,
      lead.payment_terms,
      lead.quotation_number,
      lead.outcome_reason,
      lead.commercial_notes,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(search.trim().toLowerCase());
  });

  const totalFilteredLeads = filteredLeads.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredLeads / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = totalFilteredLeads === 0 ? 0 : (currentPage - 1) * pageSize;
  const endIndex = totalFilteredLeads === 0 ? 0 : Math.min(startIndex + pageSize, totalFilteredLeads);
  const paginatedLeads = filteredLeads.slice(startIndex, endIndex);
  const pageItems = buildPageItems(currentPage, totalPages);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setPage(readPageFromQuery(params.get("page")));
      setPageSize(normalizePageSize(readPageFromQuery(params.get("pageSize"))));
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    if (page !== currentPage) {
      updatePaginationUrl(pathname, currentPage, pageSize, "replace");
    }
  }, [currentPage, page, pageSize, pathname]);

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 border-b border-[#e5e8ef] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.3em] text-[#7f90aa]">
            {ROLE_LABELS[userRole]}
          </p>
          <h1 className="mt-1 text-[1.8rem] font-semibold tracking-[-0.04em] text-[#1b2f68] sm:text-[1.95rem]">
            {summary.title}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#66748b]">{summary.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-md border border-[#dbe4ef] bg-[#f6f9fd] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5f7288]">
            {summary.accessLabel}
          </span>
          <a
            href={exportExcelHref}
            className="inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)]"
          >
            Export Excel
          </a>
          <a
            href={exportPdfHref}
            className="inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)]"
          >
            Export PDF
          </a>
        </div>
      </section>

      <section className="rounded-[10px] border border-[var(--line)] bg-white px-3 py-3 shadow-[0_1px_6px_rgba(13,27,42,0.06)]">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          <StatTile label="All" value={leads.length} active={statusFilter === "All"} onClick={() => { setStatusFilter("All"); jumpToPage(1, pageSize, pathname, setPage); }} />
          <StatTile label="New" value={statusCounts["New"] ?? 0} active={statusFilter === "New"} onClick={() => { setStatusFilter("New"); jumpToPage(1, pageSize, pathname, setPage); }} variant="blue" />
          <StatTile label="Contacted" value={statusCounts["Contacted"] ?? 0} active={statusFilter === "Contacted"} onClick={() => { setStatusFilter("Contacted"); jumpToPage(1, pageSize, pathname, setPage); }} variant="yellow" />
          <StatTile label="Follow-up" value={statusCounts["Follow-up"] ?? 0} active={statusFilter === "Follow-up"} onClick={() => { setStatusFilter("Follow-up"); jumpToPage(1, pageSize, pathname, setPage); }} variant="red" />
          <StatTile label="Won" value={statusCounts["Won"] ?? 0} active={statusFilter === "Won"} onClick={() => { setStatusFilter("Won"); jumpToPage(1, pageSize, pathname, setPage); }} variant="green" />
          <StatTile label="Closed" value={statusCounts["Closed"] ?? 0} active={statusFilter === "Closed"} onClick={() => { setStatusFilter("Closed"); jumpToPage(1, pageSize, pathname, setPage); }} />
          <StatTile label="Open" value={pendingLeads} active={false} onClick={() => undefined} staticTile />
          <StatTile label="Due" value={dueFollowUps} active={false} onClick={() => undefined} variant="yellow" staticTile />
          {registerVariant === "standard" ? (
            <>
              <StatTile label="Email" value={sourceCounts["Sales Email"] ?? 0} active={sourceFilter === "Email"} onClick={() => { setSourceFilter(sourceFilter === "Email" ? "All" : "Email"); jumpToPage(1, pageSize, pathname, setPage); }} variant="indigo" />
              <StatTile label="CMS" value={sourceCounts["Website CMS"] ?? 0} active={sourceFilter === "CMS"} onClick={() => { setSourceFilter(sourceFilter === "CMS" ? "All" : "CMS"); jumpToPage(1, pageSize, pathname, setPage); }} variant="pink" />
              <StatTile label="Meta" value={sourceCounts.Meta ?? 0} active={sourceFilter === "Meta"} onClick={() => { setSourceFilter(sourceFilter === "Meta" ? "All" : "Meta"); jumpToPage(1, pageSize, pathname, setPage); }} variant="sky" />
            </>
          ) : null}
        </div>
      </section>

      <section className="section-card">
        <div className="tracker-toolbar">
          <div className="tracker-search-wrap">
            <span className="tracker-search-icon">Search</span>
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                replaceWithPage(1, pageSize, pathname, setPage);
              }}
              className="tracker-search-input"
              placeholder="Search name, email, phone, message..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              replaceWithPage(1, pageSize, pathname, setPage);
            }}
            className="tracker-select sm:w-auto"
          >
            <option value="All">All Statuses</option>
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          {!lockedSourceLabel ? (
            <select
              value={sourceFilter}
              onChange={(event) => {
                setSourceFilter(event.target.value);
                replaceWithPage(1, pageSize, pathname, setPage);
              }}
              className="tracker-select sm:w-auto"
            >
              <option value="All">All Sources</option>
              {sourceOptions.map((source) => (
                <option key={source} value={source}>
                  {getLeadSourceOptionLabel(source)}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex min-h-[34px] items-center rounded-md border border-[#dbe4ef] bg-[#f6f9fd] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5f7288]">
              {lockedSourceLabel}
            </span>
          )}

          {registerVariant === "export" ? (
            <>
              <select
                value={exportSubSourceFilter}
                onChange={(event) => {
                  setExportSubSourceFilter(event.target.value);
                  replaceWithPage(1, pageSize, pathname, setPage);
                }}
                className="tracker-select sm:w-auto"
              >
                <option value="All">All Sub-sources</option>
                {exportSubSourceOptions.map((source) => <option key={source} value={source}>{source}</option>)}
              </select>
              <select
                value={countryFilter}
                onChange={(event) => {
                  setCountryFilter(event.target.value);
                  replaceWithPage(1, pageSize, pathname, setPage);
                }}
                className="tracker-select sm:w-auto"
              >
                <option value="All">All Countries</option>
                {countryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </>
          ) : null}

          {userRole === "sales_user" ? (
            <button
              type="button"
              onClick={() => {
                setShowAssignedOnly((current) => !current);
                replaceWithPage(1, pageSize, pathname, setPage);
              }}
              className={`inline-flex min-h-[34px] items-center rounded-md border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] transition ${
                showAssignedOnly
                  ? "border-[var(--highlight)] bg-[#fefaef] text-[var(--text-main)]"
                  : "border-[#dbe4ef] bg-[#f6f9fd] text-[#5f7288]"
              }`}
            >
              {showAssignedOnly ? `My Assigned (${assignedToMeCount})` : "Show My Assigned"}
            </button>
          ) : null}

          {userRole === "super_admin" ? (
            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly((current) => !current);
                replaceWithPage(1, pageSize, pathname, setPage);
              }}
              aria-pressed={showFavoritesOnly}
              className={`inline-flex min-h-[34px] items-center gap-2 rounded-md border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${
                showFavoritesOnly
                  ? "border-amber-300 bg-amber-50 text-amber-800 shadow-[0_2px_10px_rgba(217,119,6,0.1)]"
                  : "border-[#dbe4ef] bg-[#f6f9fd] text-[#5f7288] hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
              }`}
            >
              <span aria-hidden="true" className="text-sm leading-none text-amber-500">★</span>
              {showFavoritesOnly ? `Favorites (${favoriteCount})` : `Show Favorites (${favoriteCount})`}
            </button>
          ) : null}

          {canCreateLead ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-[34px] w-full items-center justify-center rounded-md bg-[var(--highlight)] px-4 text-xs font-semibold text-white transition hover:brightness-95 sm:w-auto"
            >
              + Add Lead
            </button>
          ) : null}

          <span className="tracker-count-label">
            {totalFilteredLeads === 0
              ? `0 of ${leads.length} leads`
              : `Showing ${startIndex + 1}-${endIndex} of ${totalFilteredLeads} filtered leads`}
          </span>
        </div>

        {totalFilteredLeads === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-muted)] px-4 py-10 text-center text-sm text-[var(--text-faint)]">
            No leads match your current search or filters.
          </div>
        ) : null}

        <div className={`lead-table-wrap mt-4 ${totalFilteredLeads === 0 ? "hidden" : "block"}`}>
          <table className="lead-html-table min-w-full text-left text-sm">
            <thead>
              <tr>
                <th className="w-14">#</th>
                {userRole === "super_admin" ? <th className="w-12 text-center">Fav.</th> : null}
                <th>Lead</th>
                <th>Date</th>
                {userRole !== "viewer" ? <th>Contact</th> : null}
                {registerVariant === "export" ? <th>Country</th> : <th>Source</th>}
                {registerVariant === "export" ? <th>Sub-source</th> : null}
                {userRole !== "viewer" ? <th>Requirement</th> : null}
                <th>Status</th>
                <th>Priority</th>
                <th>Follow-up</th>
                <th>Assigned</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedLeads.map((lead, index) => (
                <tr
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  className={`cursor-pointer ${
                    isLeadAssignedToUser(lead.assigned_person_name, normalizedUserName, userAssignmentLabels)
                      ? "bg-[#fffaf0]"
                      : ""
                  }`}
                >
                  <td className="text-xs font-semibold text-[var(--text-faint)]">{startIndex + index + 1}</td>
                  {userRole === "super_admin" ? (
                    <td className="text-center">
                      <FavoriteLeadButton isFavorite={lead.is_favorite} leadCode={lead.lead_id} />
                    </td>
                  ) : null}
                  <td>
                    <div className="font-semibold text-[var(--text-main)]">
                      {lead.company_name || lead.customer_name || "Unnamed lead"}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-faint)]">
                      {lead.customer_name && lead.company_name ? lead.customer_name : lead.lead_id}
                    </p>
                  </td>
                  <td className="text-[var(--text-subtle)]">{formatDate(lead.date_received)}</td>
                  {userRole !== "viewer" ? (
                    <td className="text-[var(--text-subtle)]">
                      <div className="max-w-56 space-y-1 text-xs">
                        <div className="break-all">{lead.email || "Email not provided"}</div>
                        <div className="whitespace-nowrap">{lead.phone || "Phone not provided"}</div>
                      </div>
                    </td>
                  ) : null}
                  {registerVariant === "export" ? (
                    <>
                      <td className="text-[var(--text-subtle)]">{lead.country || "Not set"}</td>
                      <td className="text-[var(--text-subtle)]">
                        {lead.export_sub_source === "Other"
                          ? lead.export_sub_source_other || "Other"
                          : lead.export_sub_source || "Not set"}
                      </td>
                    </>
                  ) : (
                    <td><SourceBadge source={lead.source} /></td>
                  )}
                  {userRole !== "viewer" ? (
                    <td className="text-[var(--text-subtle)]">
                      <div className="max-w-72 text-xs leading-5">{compactText(lead.requirement, 96)}</div>
                    </td>
                  ) : null}
                  <td>
                    <StatusPill value={lead.status} />
                  </td>
                  <td>
                    <StatusPill value={lead.priority} variant="priority" />
                  </td>
                  <td className="text-[var(--text-subtle)]">{formatDate(lead.next_followup_date)}</td>
                  <td className="text-[var(--text-subtle)]">
                    <div className="text-xs font-medium">
                      {lead.assigned_person_name || "Unassigned"}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedLead(lead);
                      }}
                      className="inline-flex rounded-md border border-[#dbe4ef] bg-[#f7faff] px-3 py-1.5 text-[11px] font-semibold text-[#102452] transition hover:border-[#c3d2e4] hover:bg-[#eef4fb]"
                    >
                      {userRole === "viewer" ? "View" : "Open"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalFilteredLeads > 0 ? (
          <div className="mt-4 flex flex-col gap-3 rounded-[10px] border border-[var(--line)] bg-[#f8f9fc] px-3 py-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <span className="text-xs font-medium text-[var(--text-subtle)]">
                Page {currentPage} of {totalPages}
              </span>
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-subtle)]">
                Rows
                <select
                  value={pageSize}
                  onChange={(event) => {
                    const nextPageSize = normalizePageSize(Number(event.target.value));
                    setPageSize(nextPageSize);
                    replaceWithPage(1, nextPageSize, pathname, setPage);
                  }}
                  className="tracker-select min-w-[86px] bg-white"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => jumpToPage(Math.max(1, currentPage - 1), pageSize, pathname, setPage)}
                disabled={currentPage === 1}
                className="inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--line)] bg-white px-3 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Previous
              </button>

              {pageItems.map((item, index) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${index}`}
                    className="inline-flex min-h-9 min-w-9 items-center justify-center px-1 text-xs font-semibold text-[var(--text-faint)]"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => jumpToPage(item, pageSize, pathname, setPage)}
                    className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border px-3 text-xs font-semibold transition ${
                      item === currentPage
                        ? "border-[#1b3a73] bg-[#1b3a73] text-white"
                        : "border-[var(--line)] bg-white text-[var(--text-main)] hover:border-[var(--highlight)]"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}

              <button
                type="button"
                onClick={() => jumpToPage(Math.min(totalPages, currentPage + 1), pageSize, pathname, setPage)}
                disabled={currentPage === totalPages}
                className="inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--line)] bg-white px-3 text-xs font-semibold text-[var(--text-main)] transition hover:border-[var(--highlight)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {selectedLead ? (
        <ModalShell title={selectedLead.company_name || selectedLead.customer_name || selectedLead.lead_id} onClose={() => setSelectedLead(null)}>
          <div className="grid gap-3 md:grid-cols-2">
            <DetailRow label="Lead code" value={selectedLead.lead_id} />
            <DetailRow label="Source" value={<SourceBadge source={selectedLead.source} />} />
            {registerVariant === "export" ? (
              <>
                <DetailRow label="Sub-source" value={selectedLead.export_sub_source === "Other" ? selectedLead.export_sub_source_other || "Other" : selectedLead.export_sub_source || "Not set"} />
                <DetailRow label="Quantity" value={[selectedLead.quantity, selectedLead.quantity_unit].filter(Boolean).join(" ") || "Not set"} />
                <DetailRow label="Destination / Incoterm" value={[selectedLead.destination_port, selectedLead.incoterm].filter(Boolean).join(" / ") || "Not set"} />
              </>
            ) : null}
            <DetailRow label="Email" value={selectedLead.email || "Not provided"} />
            <DetailRow label="Phone" value={selectedLead.phone || "Not provided"} />
            <DetailRow
              label="Geography"
              value={[selectedLead.city, selectedLead.region, selectedLead.country].filter(Boolean).join(", ") || "Not provided"}
            />
            <DetailRow label="Address" value={selectedLead.location || "Not provided"} />
            <DetailRow label="Enquiry date" value={formatDate(selectedLead.date_received)} />
            <DetailRow label="Assigned person" value={selectedLead.assigned_person_name || "Unassigned"} />
          </div>

          <div className="mt-4 rounded-lg bg-[var(--surface-muted)] px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-faint)]">Message</p>
            <p className="mt-2 text-sm leading-6 text-[var(--text-main)]">{selectedLead.requirement || "Not provided"}</p>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Update lead</p>
              <h4 className="mt-1 text-lg font-semibold text-[var(--text-main)]">
                {userRole === "viewer"
                  ? "Read-only lead record"
                  : userRole === "sales_user"
                    ? "Status, priority, follow-up, and notes"
                    : "Status, follow-up, and notes"}
              </h4>
              <div className="mt-4">
                <LeadUpdateForm
                  allowExportCommercialEdit={isExportSalesUser}
                  lead={selectedLead}
                  editScope={leadEditScope}
                  compact
                  onSuccess={() => setSelectedLead(null)}
                />
              </div>
            </div>

            {canAssign ? (
              <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Assignment</p>
                <h4 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Set assigned person</h4>
                <div className="mt-4">
                  <LeadAssignmentForm lead={selectedLead} onSuccess={() => setSelectedLead(null)} />
                </div>
              </div>
            ) : userRole === "viewer" ? (
              <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-faint)]">Access</p>
                <h4 className="mt-1 text-lg font-semibold text-[var(--text-main)]">Viewer restrictions</h4>
                <div className="mt-4 rounded-lg bg-[#f7faff] px-4 py-4 text-sm leading-6 text-[#55697f]">
                  Viewers can review lead details, contact information, source, status, priority, and follow-up dates,
                  but cannot update records or change assignments.
                </div>
              </div>
            ) : null}
          </div>
        </ModalShell>
      ) : null}

      {createOpen ? (
        <ModalShell title="Add New Lead" onClose={() => setCreateOpen(false)}>
          <div className="mt-6">
            <CreateLeadForm
              allowedSources={allowedSources}
              canAssign={canAssign}
              compact
              fixedSource={createLeadSource}
              onSuccess={() => setCreateOpen(false)}
              selfAssignTo={isExportSalesUser ? userName : undefined}
            />
          </div>
        </ModalShell>
      ) : null}
    </div>
  );
}

function getRoleSummary(
  role: AppRole,
  userName: string,
  titleOverride?: string,
  subtitleOverride?: string,
) {
  if (role === "sales_user") {
    return {
      title: titleOverride ?? "Lead Register",
      subtitle:
        subtitleOverride ??
        `Full lead visibility for ${userName}, with status, priority, and follow-up updates enabled.`,
      accessLabel: "Lead updater",
    };
  }

  if (role === "viewer") {
    return {
      title: titleOverride ?? "Lead View",
      subtitle:
        subtitleOverride ??
        "This is a read-only lead monitor for reviewing enquiries, pipeline status, and follow-up visibility.",
      accessLabel: "Read only access",
    };
  }

  return {
    title: titleOverride ?? "Lead Register",
    subtitle:
      subtitleOverride ??
      "View, update, assign, and manage your full lead register with operational control.",
    accessLabel: "Full operational access",
  };
}

function StatTile({
  label,
  value,
  active,
  onClick,
  variant = "default",
  staticTile = false,
}: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
  variant?: "default" | "blue" | "yellow" | "red" | "green" | "indigo" | "pink" | "cyan" | "sky";
  staticTile?: boolean;
}) {
  const variants: Record<string, string> = {
    default: "text-[#0d1b2a]",
    blue: "text-[#084298]",
    yellow: "text-[#856404]",
    red: "text-[#842029]",
    green: "text-[#0f5132]",
    indigo: "text-[#3730a3]",
    pink: "text-[#9d174d]",
    cyan: "text-[#0e7490]",
    sky: "text-[#0369a1]",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={staticTile}
      className={`rounded-lg border bg-[#f8f9fc] px-4 py-3 text-center transition ${
        active
          ? "border-[var(--highlight)] bg-[#fefaef]"
          : "border-[#edf1f6] hover:border-[rgba(201,151,58,0.28)]"
      } ${staticTile ? "cursor-default hover:border-[#edf1f6]" : ""}`}
    >
      <div className={`text-[22px] font-extrabold ${variants[variant]}`}>{value}</div>
      <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#666]">{label}</div>
    </button>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="tracker-modal-backdrop" role="dialog" aria-modal="true">
      <div className="tracker-modal-card">
        <div className="flex items-start justify-between gap-4 rounded-t-[12px] bg-[#0d1b2a] px-4 py-4 sm:px-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">Lead details</p>
            <h3 className="mt-1 text-lg font-semibold text-[#f2d79e] sm:text-xl">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-lg text-white transition hover:bg-white/8"
          >
            &times;
          </button>
        </div>

        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-white px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-faint)]">
        {label}
      </p>
      <div className="mt-1.5 break-words text-sm font-medium leading-6 text-[var(--text-main)]">{value}</div>
    </div>
  );
}

function buildPageItems(currentPage: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages] as const;
  }

  if (currentPage >= totalPages - 2) {
    return [1, "ellipsis", totalPages - 3, totalPages - 2, totalPages - 1, totalPages] as const;
  }

  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages] as const;
}

const PAGE_SIZE_OPTIONS = [30, 50, 100] as const;

function getUserAssignmentLabels(userName: string) {
  const normalizedFullName = normalizeAssignmentLabel(userName);

  if (!normalizedFullName) {
    return [];
  }

  const labels = new Set<string>([normalizedFullName]);
  const parts = normalizedFullName.split(" ").filter(Boolean);

  if (parts.length > 0) {
    labels.add(parts[0]);
  }

  return Array.from(labels);
}

function normalizeAssignmentLabel(value: string | null | undefined) {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function isLeadAssignedToUser(
  assignedPersonName: string | null | undefined,
  normalizedUserName: string,
  userAssignmentLabels: string[],
) {
  const normalizedAssignedName = normalizeAssignmentLabel(assignedPersonName);

  if (!normalizedAssignedName) {
    return false;
  }

  if (normalizedAssignedName === normalizedUserName) {
    return true;
  }

  return userAssignmentLabels.includes(normalizedAssignedName);
}

function readPageFromQuery(value: string | null) {
  const parsedValue = Number.parseInt(value ?? "1", 10);

  if (!Number.isFinite(parsedValue) || parsedValue < 1) {
    return 1;
  }

  return parsedValue;
}

function normalizePageSize(value: number) {
  return PAGE_SIZE_OPTIONS.includes(value as (typeof PAGE_SIZE_OPTIONS)[number]) ? value : 30;
}

function buildPaginationUrl(pathname: string, page: number, pageSize: number) {
  const params = new URLSearchParams(window.location.search);

  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(page));
  }

  if (pageSize === 30) {
    params.delete("pageSize");
  } else {
    params.set("pageSize", String(pageSize));
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function updatePaginationUrl(
  pathname: string,
  page: number,
  pageSize: number,
  mode: "push" | "replace",
) {
  const nextUrl = buildPaginationUrl(pathname, page, pageSize);
  const currentUrl = `${window.location.pathname}${window.location.search}`;

  if (nextUrl === currentUrl) {
    return;
  }

  if (mode === "push") {
    window.history.pushState(null, "", nextUrl);
    return;
  }

  window.history.replaceState(null, "", nextUrl);
}

function jumpToPage(
  nextPage: number,
  pageSize: number,
  pathname: string,
  setPage: React.Dispatch<React.SetStateAction<number>>,
) {
  setPage(nextPage);
  updatePaginationUrl(pathname, nextPage, pageSize, "push");
}

function replaceWithPage(
  nextPage: number,
  pageSize: number,
  pathname: string,
  setPage: React.Dispatch<React.SetStateAction<number>>,
) {
  setPage(nextPage);
  updatePaginationUrl(pathname, nextPage, pageSize, "replace");
}
