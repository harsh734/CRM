import { LeadTrackerBoard } from "@/components/lead-tracker-board";
import { getLeadHomePath, requireUser } from "@/lib/auth";
import { getVisibleLeads } from "@/lib/data";
import { redirect } from "next/navigation";

export default async function IndiaMartPage(props: PageProps<"/indiamart">) {
  const user = await requireUser();
  if (user.leadScope !== "all" && user.leadScope !== "domestic" && user.leadScope !== "indiamart") {
    redirect(getLeadHomePath(user.leadScope));
  }
  const searchParams = await props.searchParams;
  const leads = await getVisibleLeads(user, { source: "IndiaMART" });

  return (
    <LeadTrackerBoard
      createLeadSource="IndiaMART"
      exportExcelHref="/api/exports/indiamart/excel"
      exportPdfHref="/api/exports/indiamart/pdf"
      initialPage={parsePageParam(searchParams.page)}
      initialPageSize={parsePageSizeParam(searchParams.pageSize)}
      leads={leads}
      lockedSourceLabel="IndiaMART only"
      registerVariant="indiamart"
      subtitleOverride={
        user.canImportIndiaMart
          ? "Review and monitor IndiaMART enquiries in a dedicated read-only lead register."
          : "Track, update, assign, and monitor only IndiaMART enquiries in a dedicated lead register."
      }
      titleOverride="IndiaMART Leads"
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
