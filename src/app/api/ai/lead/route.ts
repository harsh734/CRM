import { z } from "zod";

import { generateLeadInsight } from "@/lib/ai-insights";
import { getCurrentUser } from "@/lib/auth";
import { getLeadByCode } from "@/lib/data";
import { getGeminiConfig } from "@/lib/gemini";

const requestSchema = z.object({
  leadCode: z.string().min(1),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "super_admin" && user.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!getGeminiConfig().isConfigured) {
    return Response.json(
      { error: "Gemini is not configured yet. Add GEMINI_API_KEY on the server first." },
      { status: 503 },
    );
  }

  let payload: z.infer<typeof requestSchema>;
  try {
    payload = requestSchema.parse(await request.json());
  } catch {
    return Response.json({ error: "Lead request is invalid." }, { status: 400 });
  }

  const lead = await getLeadByCode(user, payload.leadCode);
  if (!lead) {
    return Response.json({ error: "Lead not found." }, { status: 404 });
  }

  try {
    const insight = await generateLeadInsight(lead);
    return Response.json({ insight });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to generate AI lead brief." },
      { status: 500 },
    );
  }
}
