import { LeadTrackerBoard } from "@/components/lead-tracker-board";
import { requireUser } from "@/lib/auth";
import { getVisibleLeads } from "@/lib/data";

interface WonLeadsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function WonLeadsPage(props: WonLeadsPageProps) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const leads = await getVisibleLeads(user, { status: "Won" });

  return (
    <LeadTrackerBoard
      allowCreateLead={false}
      exportExcelHref="/api/exports/won-leads/excel"
      exportPdfHref="/api/exports/won-leads/pdf"
      initialPage={parsePageParam(searchParams.page)}
      initialPageSize={parsePageSizeParam(searchParams.pageSize)}
      leads={leads}
      subtitleOverride="A dedicated conversion register for all visible won enquiries, with the same lead modal flow and source filters."
      titleOverride="Won Leads"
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
