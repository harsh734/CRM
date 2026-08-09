import { LeadTrackerBoard } from "@/components/lead-tracker-board";
import { getLeadHomePath, requireUser } from "@/lib/auth";
import { EXPORT_LEAD_SOURCE } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";
import { redirect } from "next/navigation";

interface ExportLeadsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ExportLeadsPage(props: ExportLeadsPageProps) {
  const user = await requireUser();
  if (user.leadScope !== "all" && user.leadScope !== "export") {
    redirect(getLeadHomePath(user.leadScope));
  }
  const searchParams = await props.searchParams;
  const leads = await getVisibleLeads(user, { source: EXPORT_LEAD_SOURCE });

  return (
    <LeadTrackerBoard
      createLeadSource={EXPORT_LEAD_SOURCE}
      exportExcelHref="/api/exports/export-leads/excel"
      exportPdfHref="/api/exports/export-leads/pdf"
      initialPage={parsePageParam(searchParams.page)}
      initialPageSize={parsePageSizeParam(searchParams.pageSize)}
      leads={leads}
      lockedSourceLabel="Export only"
      registerVariant="export"
      subtitleOverride="Manage international enquiries from first contact through quotation, follow-up, conversion, and dispatch planning."
      titleOverride="Export Leads"
      userName={user.fullName}
      userLeadScope={user.leadScope}
      userRole={user.role}
    />
  );
}

function parsePageParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsedValue = Number.parseInt(rawValue ?? "1", 10);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 1;
}

function parsePageSizeParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsedValue = Number.parseInt(rawValue ?? "30", 10);
  return parsedValue === 50 || parsedValue === 100 ? parsedValue : 30;
}
