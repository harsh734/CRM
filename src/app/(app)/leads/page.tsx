import { LeadTrackerBoard } from "@/components/lead-tracker-board";
import { getLeadHomePath, requireUser } from "@/lib/auth";
import { LEAD_REGISTER_SOURCES } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";
import { redirect } from "next/navigation";

export default async function LeadsPage(props: PageProps<"/leads">) {
  const user = await requireUser();
  if (user.leadScope !== "all" && user.leadScope !== "domestic" && user.leadScope !== "standard") {
    redirect(getLeadHomePath(user.leadScope));
  }
  const searchParams = await props.searchParams;
  const leads = await getVisibleLeads(user, {
    excludeSources: ["DashLoc", "IndiaMART", "Export"],
  });

  return (
    <LeadTrackerBoard
      allowedSources={LEAD_REGISTER_SOURCES}
      initialPage={parsePageParam(searchParams.page)}
      initialPageSize={parsePageSizeParam(searchParams.pageSize)}
      leads={leads}
      userName={user.fullName}
      userLeadScope={user.leadScope}
      userRole={user.role}
    />
  );
}

function parsePageParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsedValue = Number.parseInt(rawValue ?? "1", 10);

  if (!Number.isFinite(parsedValue) || parsedValue < 1) {
    return 1;
  }

  return parsedValue;
}

function parsePageSizeParam(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsedValue = Number.parseInt(rawValue ?? "30", 10);

  if (parsedValue === 50 || parsedValue === 100) {
    return parsedValue;
  }

  return 30;
}
