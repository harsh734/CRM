import { getCurrentUser } from "@/lib/auth";
import { getVisibleLeads } from "@/lib/data";
import { buildExcelBuffer } from "@/lib/exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await getVisibleLeads(user, { source: "IndiaMART" });
  const buffer = buildExcelBuffer(leads, {
    fileTitle: "Responsive Industries IndiaMART Leads",
    reportSubtitle: "IndiaMART Lead Export Summary",
    worksheetName: "IndiaMART Leads",
  });

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="responsive-industries-indiamart-leads.xlsx"',
    },
  });
}
