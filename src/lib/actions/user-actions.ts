"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { APP_ROLES, LEAD_SCOPES } from "@/lib/constants";
import { createAuditLog } from "@/lib/audit";
import { assertRole, requireUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";
import type { ActionState, AppRole, LeadScope } from "@/lib/types";

const createUserSchema = z.object({
  fullName: z.string().min(2, "Full name is required."),
  email: z.string().email().trim(),
  role: z.enum(APP_ROLES),
  leadScope: z.enum(LEAD_SCOPES),
  importAccess: z.enum(["none", "indiamart"]),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export async function createUserAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const actor = await assertRole(["super_admin"]);
  const parsed = createUserSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    role: formData.get("role"),
    leadScope: formData.get("leadScope"),
    importAccess: formData.get("importAccess") ?? "none",
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Please correct the user details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = getSupabaseAdminClient();
  const authResult = await admin.auth.admin.createUser({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.fullName,
    },
  });

  if (authResult.error || !authResult.data.user) {
    return { error: authResult.error?.message ?? "Failed to create the auth user." };
  }

  const userId = authResult.data.user.id;
  const isIndiaMartImporter = parsed.data.importAccess === "indiamart";
  const role: AppRole = isIndiaMartImporter ? "viewer" : parsed.data.role;
  const leadScope: LeadScope = isIndiaMartImporter
    ? "indiamart"
    : role === "sales_user"
      ? parsed.data.leadScope
      : "all";
  const { error } = await admin.from("app_users").insert({
    id: userId,
    full_name: parsed.data.fullName,
    email: parsed.data.email.toLowerCase(),
    role,
    lead_scope: leadScope,
    can_import_indiamart: isIndiaMartImporter,
    is_active: true,
    created_by: actor.id,
  });

  if (error) {
    await admin.auth.admin.deleteUser(userId);
    return { error: `User record could not be created: ${error.message}` };
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "user_created",
    entityType: "user",
    entityId: userId,
    details: {
      email: parsed.data.email.toLowerCase(),
      role,
      leadScope,
      importAccess: isIndiaMartImporter ? "indiamart" : "none",
    },
  });

  revalidatePath("/users");
  return { success: "User created successfully." };
}

export async function updateUserRoleAction(formData: FormData) {
  const actor = await assertRole(["super_admin"]);
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "") as AppRole;
  const requestedLeadScope = String(formData.get("leadScope") ?? "all") as LeadScope;
  const importAccess = String(formData.get("importAccess") ?? "none");

  if (
    !userId ||
    !APP_ROLES.includes(role) ||
    !LEAD_SCOPES.includes(requestedLeadScope) ||
    !["none", "indiamart"].includes(importAccess)
  ) {
    throw new Error("Invalid role update request");
  }

  const isIndiaMartImporter = importAccess === "indiamart";
  const effectiveRole: AppRole = isIndiaMartImporter ? "viewer" : role;
  const leadScope: LeadScope = isIndiaMartImporter
    ? "indiamart"
    : effectiveRole === "sales_user"
      ? requestedLeadScope
      : "all";
  const admin = getSupabaseAdminClient();
  const { error } = await admin
    .from("app_users")
    .update({
      role: effectiveRole,
      lead_scope: leadScope,
      can_import_indiamart: isIndiaMartImporter,
    })
    .eq("id", userId);

  if (error) {
    throw new Error(error.message);
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "user_role_updated",
    entityType: "user",
    entityId: userId,
    details: {
      role: effectiveRole,
      leadScope,
      importAccess: isIndiaMartImporter ? "indiamart" : "none",
    },
  });

  revalidatePath("/users");
}

export async function toggleUserActiveAction(formData: FormData) {
  const actor = await assertRole(["super_admin"]);
  const targetUserId = String(formData.get("userId") ?? "");
  const nextState = String(formData.get("nextState") ?? "") === "true";

  if (!targetUserId || targetUserId === actor.id) {
    throw new Error("You cannot deactivate your own account.");
  }

  const admin = getSupabaseAdminClient();
  const { error } = await admin
    .from("app_users")
    .update({ is_active: nextState })
    .eq("id", targetUserId);

  if (error) {
    throw new Error(error.message);
  }

  await createAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: nextState ? "user_activated" : "user_deactivated",
    entityType: "user",
    entityId: targetUserId,
  });

  revalidatePath("/users");
}

export async function refreshUsersAction() {
  await requireUser();
  revalidatePath("/users");
}
