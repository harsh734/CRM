import { getSupabaseAdminClient } from "@/lib/supabase";

interface AuditInput {
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
}

export async function createAuditLog(input: AuditInput) {
  try {
    const supabase = getSupabaseAdminClient();
    await supabase.from("audit_logs").insert({
      actor_user_id: input.actorUserId ?? null,
      actor_email: input.actorEmail ?? null,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      details: input.details ?? null,
    });
  } catch (error) {
    console.error("Failed to write audit log", error);
  }
}
