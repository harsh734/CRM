"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { createAuditLog } from "@/lib/audit";
import { getAppUserProfile, requireUser } from "@/lib/auth";
import { getAppBaseUrl, getSupabaseConfig } from "@/lib/env";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase";
import type { ActionState, AppUserRecord } from "@/lib/types";

const loginSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const passwordResetRequestSchema = z.object({
  email: z.string().email("Enter a valid email address.").trim(),
  appUrl: z.string().trim().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8, "Enter your current password."),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(8, "Please confirm the new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from the current password.",
    path: ["newPassword"],
  });

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(8, "Please confirm the new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  });

export async function loginAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "Invalid email or password." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.id || !user.email) {
    await supabase.auth.signOut();
    return { error: "Unable to establish a secure session." };
  }

  const profile = (await getAppUserProfile(user.id)) as AppUserRecord | null;

  if (!profile) {
    await supabase.auth.signOut();
    return {
      error:
        "Your login exists, but no lead-system access record is set up yet. Please contact the Super Admin.",
    };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Your lead-system account is inactive. Please contact the Super Admin." };
  }

  const admin = getSupabaseAdminClient();
  await admin
    .from("app_users")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", user.id);

  await createAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "login",
    entityType: "user",
    entityId: user.id,
  });

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id && user.email) {
    await createAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "logout",
      entityType: "user",
      entityId: user.id,
    });
  }

  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordResetAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = passwordResetRequestSchema.safeParse({
    email: formData.get("email"),
    appUrl: formData.get("appUrl"),
  });

  if (!parsed.success) {
    return {
      error: "Please correct the email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const requestHeaders = await headers();
  const supabase = await getSupabaseServerClient();
  const submittedAppUrl = parsed.data.appUrl
    ? z.string().url().safeParse(parsed.data.appUrl)
    : null;
  const baseUrl = submittedAppUrl?.success
    ? submittedAppUrl.data.replace(/\/+$/, "")
    : getAppBaseUrl(requestHeaders);
  const redirectTo = `${baseUrl}/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo,
  });

  if (error) {
    console.error("Password reset request failed", error);

    if (
      "status" in error &&
      typeof error.status === "number" &&
      error.status === 429
    ) {
      return {
        error:
          "Password reset email limit reached for now. Please wait a while before trying again.",
      };
    }

    return {
      error: "We could not send the reset link right now. Please try again in a moment.",
    };
  }

  await createAuditLog({
    actorEmail: parsed.data.email,
    action: "password_reset_requested",
    entityType: "user",
  });

  return {
    success:
      "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function changePasswordAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: "Please correct the password fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const user = await requireUser();
  const config = getSupabaseConfig();
  const verifier = createClient(config.url, config.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error: verifyError } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });

  if (verifyError) {
    return {
      error: "Current password is incorrect.",
      fieldErrors: {
        currentPassword: ["Current password is incorrect."],
      },
    };
  }

  await verifier.auth.signOut();

  const admin = getSupabaseAdminClient();
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    password: parsed.data.newPassword,
  });

  if (error) {
    console.error("Password change failed", error);
    return {
      error: "Unable to update the password right now. Please try again.",
    };
  }

  await createAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "password_changed",
    entityType: "user",
    entityId: user.id,
  });

  return { success: "Password updated successfully." };
}

export async function resetPasswordAction(
  _previousState: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: "Please correct the password fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user?.id || !user.email) {
    return {
      error: "Your reset session is missing or expired. Please request a fresh reset link.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });

  if (error) {
    console.error("Password reset completion failed", error);
    return {
      error: "Unable to save the new password. Please request a fresh reset link and try again.",
    };
  }

  await createAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "password_reset_completed",
    entityType: "user",
    entityId: user.id,
  });

  redirect("/dashboard");
}
