import { cache } from "react";
import { redirect } from "next/navigation";

import { createAuditLog } from "@/lib/audit";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase";
import { isSandboxMode, MOCK_USERS, SANDBOX_USER } from "@/lib/sandbox";
import type { AppRole, AppUserRecord, AuthenticatedUser, LeadScope } from "@/lib/types";

function mapUser(record: AppUserRecord): AuthenticatedUser {
  return {
    id: record.id,
    fullName: record.full_name,
    email: record.email,
    role: record.role,
    leadScope: record.lead_scope ?? "all",
    canImportIndiaMart: record.can_import_indiamart ?? false,
    isActive: record.is_active,
  };
}

export async function getAppUserProfile(userId: string) {
  if (isSandboxMode()) {
    return MOCK_USERS.find((user) => user.id === userId) ?? null;
  }

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("id", userId)
    .maybeSingle<AppUserRecord>();

  if (data) {
    return data;
  }

  if (error) {
    console.warn("Falling back to admin profile lookup for authenticated user", error.message);
  }

  const admin = getSupabaseAdminClient();
  const { data: adminData, error: adminError } = await admin
    .from("app_users")
    .select("*")
    .eq("id", userId)
    .maybeSingle<AppUserRecord>();

  if (adminError) {
    console.error("Failed to load authenticated user profile", adminError);
    return null;
  }

  return adminData ?? null;
}

export const getCurrentUser = cache(async () => {
  if (isSandboxMode()) {
    return SANDBOX_USER;
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.id) {
    return null;
  }

  const profile = await getAppUserProfile(user.id);

  if (!profile || !profile.is_active) {
    return null;
  }

  return mapUser(profile);
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(allowedRoles: AppRole[]) {
  const user = await requireUser();
  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard");
  }
  return user;
}

export async function assertRole(allowedRoles: AppRole[]) {
  const user = await requireUser();
  if (!allowedRoles.includes(user.role)) {
    throw new Error("Unauthorized");
  }
  return user;
}

export function userCanImport(user: AuthenticatedUser) {
  return user.role === "super_admin" || user.role === "admin" || user.canImportIndiaMart;
}

export function isIndiaMartOnlyImporter(user: AuthenticatedUser) {
  return user.canImportIndiaMart && user.role !== "super_admin" && user.role !== "admin";
}

export async function requireImportAccess() {
  const user = await requireUser();
  if (!userCanImport(user)) {
    redirect("/dashboard");
  }
  return user;
}

export function getLeadHomePath(scope: LeadScope) {
  if (scope === "export") return "/export-leads";
  if (scope === "indiamart") return "/indiamart";
  return "/leads";
}

export async function signOutServer() {
  if (isSandboxMode()) {
    return;
  }

  const user = await getCurrentUser();
  const supabase = await getSupabaseServerClient();
  await supabase.auth.signOut();

  if (user) {
    await createAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "logout",
      entityType: "user",
      entityId: user.id,
    });
  }
}
