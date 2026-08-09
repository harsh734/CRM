import { getCurrentUser } from "@/lib/auth";
import { getVisibleLeads } from "@/lib/data";
import { buildPdfBuffer } from "@/lib/exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await getVisibleLeads(user, { source: "IndiaMART" });
  const buffer = await buildPdfBuffer(leads, {
    fileTitle: "IndiaMART Leads",
    reportSubtitle: "Responsive Industries IndiaMART Export Report",
  });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="responsive-industries-indiamart-leads.pdf"',
    },
  });
}
