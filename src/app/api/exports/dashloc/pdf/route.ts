import { getCurrentUser } from "@/lib/auth";
import { DASHLOC_LEAD_SOURCE } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";
import { buildPdfBuffer } from "@/lib/exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await getVisibleLeads(user, { source: DASHLOC_LEAD_SOURCE });
  const buffer = await buildPdfBuffer(leads, {
    fileTitle: "DashLoc Leads",
    reportSubtitle: "Responsive Industries DashLoc Export Report",
  });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="responsive-industries-dashloc-leads.pdf"',
    },
  });
}
