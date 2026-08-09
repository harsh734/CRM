import { redirect } from "next/navigation";

import { LeadTrackerBoard } from "@/components/lead-tracker-board";
import { getLeadHomePath, requireUser } from "@/lib/auth";
import { DASHLOC_LEAD_SOURCE } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";

export default async function DashLocPage(props: PageProps<"/dashloc">) {
  const user = await requireUser();
  if (user.leadScope !== "all" && user.leadScope !== "domestic" && user.leadScope !== "standard") {
    redirect(getLeadHomePath(user.leadScope));
  }

  const searchParams = await props.searchParams;
  const leads = await getVisibleLeads(user, { source: DASHLOC_LEAD_SOURCE });

  return (
    <LeadTrackerBoard
      createLeadSource={DASHLOC_LEAD_SOURCE}
      exportExcelHref="/api/exports/dashloc/excel"
      exportPdfHref="/api/exports/dashloc/pdf"
      initialPage={parsePageParam(searchParams.page)}
      initialPageSize={parsePageSizeParam(searchParams.pageSize)}
      leads={leads}
      lockedSourceLabel="DashLoc only"
      registerVariant="dashloc"
      subtitleOverride="Track, update, assign, and monitor DashLoc enquiries in a dedicated lead register."
      titleOverride="DashLoc Leads"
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
