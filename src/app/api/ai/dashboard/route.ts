import { generateDashboardInsight } from "@/lib/ai-insights";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardSnapshot } from "@/lib/data";
import { getGeminiConfig } from "@/lib/gemini";
import { isSandboxMode, MOCK_DASHBOARD_INSIGHT } from "@/lib/sandbox";

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "super_admin" && user.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isSandboxMode()) {
    return Response.json({ insight: MOCK_DASHBOARD_INSIGHT });
  }

  if (!getGeminiConfig().isConfigured) {
    return Response.json(
      { error: "Gemini is not configured yet. Add GEMINI_API_KEY on the server first." },
      { status: 503 },
    );
  }

  try {
    const snapshot = await getDashboardSnapshot(user);
    const insight = await generateDashboardInsight(snapshot);
    return Response.json({ insight });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to generate AI dashboard brief." },
      { status: 500 },
    );
  }
}
