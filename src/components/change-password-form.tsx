"use client";

import { useActionState } from "react";

import { changePasswordAction } from "@/lib/actions/auth-actions";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2 lg:col-span-2">
        <label htmlFor="currentPassword" className="text-sm font-medium text-[var(--text-subtle)]">
          Current password
        </label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          className="field"
          placeholder="Enter your current password"
          required
        />
        {fieldErrors.currentPassword?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.currentPassword[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="newPassword" className="text-sm font-medium text-[var(--text-subtle)]">
          New password
        </label>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          className="field"
          placeholder="Set a new password"
          required
          minLength={8}
        />
        {fieldErrors.newPassword?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.newPassword[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="confirmPassword" className="text-sm font-medium text-[var(--text-subtle)]">
          Confirm new password
        </label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          className="field"
          placeholder="Re-enter the new password"
          required
          minLength={8}
        />
        {fieldErrors.confirmPassword?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.confirmPassword[0]}</p>
        ) : null}
      </div>

      <p className="rounded-2xl bg-[#f7faff] px-4 py-3 text-sm text-[#55697f] lg:col-span-2">
        Use at least 8 characters and keep the password private to your internal account.
      </p>

      {state?.error ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 lg:col-span-2">{state.error}</p> : null}
      {state?.success ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 lg:col-span-2">{state.success}</p>
      ) : null}

      <div className="lg:col-span-2">
        <SubmitButton label="Update password" pendingLabel="Updating password..." />
      </div>
    </form>
  );
}
