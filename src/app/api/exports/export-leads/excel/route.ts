import { getCurrentUser } from "@/lib/auth";
import { EXPORT_LEAD_SOURCE } from "@/lib/constants";
import { getVisibleLeads } from "@/lib/data";
import { buildExportLeadsExcelBuffer } from "@/lib/export-lead-exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const leads = await getVisibleLeads(user, { source: EXPORT_LEAD_SOURCE });
  const buffer = buildExportLeadsExcelBuffer(leads);

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="responsive-industries-export-leads.xlsx"',
    },
  });
}
