import { getCurrentUser } from "@/lib/auth";
import { DASHLOC_LEAD_SOURCE } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";
import { buildExcelBuffer } from "@/lib/exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await getVisibleLeads(user, { source: DASHLOC_LEAD_SOURCE });
  const buffer = buildExcelBuffer(leads, {
    fileTitle: "Responsive Industries DashLoc Leads",
    reportSubtitle: "DashLoc Lead Export Summary",
    worksheetName: "DashLoc Leads",
  });

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="responsive-industries-dashloc-leads.xlsx"',
    },
  });
}
