import { z } from "zod";

import { generateCopilotReply, generateFallbackCopilotReply } from "@/lib/ai-insights";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardSnapshot, getVisibleLeads } from "@/lib/data";
import { getGeminiConfig } from "@/lib/gemini";
import { isSandboxMode } from "@/lib/sandbox";

const requestSchema = z.object({
  message: z.string().trim().min(3).max(280),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(500),
      }),
    )
    .max(8)
    .optional()
    .default([]),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSandboxMode() && !getGeminiConfig().isConfigured) {
    return Response.json(
      { error: "Gemini is not configured yet. Add GEMINI_API_KEY on the server first." },
      { status: 503 },
    );
  }

  const rawBody = await request.json();
  const parsedPayload = requestSchema.safeParse(rawBody);

  if (!parsedPayload.success) {
    return Response.json({ error: "Please enter a valid CRM Copilot question." }, { status: 400 });
  }

  const payload = parsedPayload.data;
  const [snapshot, leads] = await Promise.all([getDashboardSnapshot(user), getVisibleLeads(user)]);

  if (isSandboxMode()) {
    const reply = generateFallbackCopilotReply(payload.message, snapshot, leads);
    return Response.json({ reply });
  }

  try {
    const reply = await generateCopilotReply(payload.message, snapshot, leads, payload.history);
    return Response.json({ reply });
  } catch {
    const reply = generateFallbackCopilotReply(payload.message, snapshot, leads);
    return Response.json({ reply });
  }
}
