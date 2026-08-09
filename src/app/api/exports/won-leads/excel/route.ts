import { getCurrentUser } from "@/lib/auth";
import { getVisibleLeads } from "@/lib/data";
import { buildExcelBuffer } from "@/lib/exporters";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const leads = await getVisibleLeads(user, { status: "Won" });
  const buffer = buildExcelBuffer(leads);

  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="responsive-industries-won-leads.xlsx"',
    },
  });
}
