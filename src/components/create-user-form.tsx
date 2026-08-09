"use client";

import { useActionState } from "react";

import { APP_ROLES, LEAD_SCOPES, LEAD_SCOPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import { createUserAction } from "@/lib/actions/user-actions";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";

export function CreateUserForm() {
  const [state, action] = useActionState(createUserAction, undefined);
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2">
        <label htmlFor="fullName" className="text-sm font-medium text-[var(--text-subtle)]">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          className="field"
          placeholder="Team member name"
          required
          minLength={2}
        />
        {fieldErrors.fullName?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.fullName[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-[var(--text-subtle)]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="field"
          placeholder="user@responsiveindustries.com"
          required
        />
        {fieldErrors.email?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.email[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="role" className="text-sm font-medium text-[var(--text-subtle)]">
          Role
        </label>
        <select id="role" name="role" className="field" defaultValue="sales_user">
          {APP_ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
        {fieldErrors.role?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.role[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="leadScope" className="text-sm font-medium text-[var(--text-subtle)]">
          Lead access
        </label>
        <select id="leadScope" name="leadScope" className="field" defaultValue="all">
          {LEAD_SCOPES.map((scope) => (
            <option key={scope} value={scope}>
              {LEAD_SCOPE_LABELS[scope]}
            </option>
          ))}
        </select>
        <p className="text-xs text-[var(--text-faint)]">
          Applied to Sales Users. Other roles keep all-lead access.
        </p>
        {fieldErrors.leadScope?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.leadScope[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="importAccess" className="text-sm font-medium text-[var(--text-subtle)]">
          Import profile
        </label>
        <select id="importAccess" name="importAccess" className="field" defaultValue="none">
          <option value="none">No dedicated import access</option>
          <option value="indiamart">IndiaMART Importer</option>
        </select>
        <p className="text-xs text-[var(--text-faint)]">
          IndiaMART Importer automatically receives read-only IndiaMART access and can import only IndiaMART files.
        </p>
        {fieldErrors.importAccess?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.importAccess[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-[var(--text-subtle)]">
          Password
        </label>
        <PasswordInput
          id="password"
          name="password"
          className="field"
          placeholder="Set a secure password"
          required
          minLength={8}
        />
        <p className="text-xs text-[var(--text-faint)]">Use at least 8 characters.</p>
        {fieldErrors.password?.[0] ? (
          <p className="text-xs font-medium text-rose-600">{fieldErrors.password[0]}</p>
        ) : null}
      </div>

      {state?.error ? <p className="lg:col-span-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p> : null}
      {state?.success ? <p className="lg:col-span-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{state.success}</p> : null}

      <div className="lg:col-span-2">
        <SubmitButton label="Create user" pendingLabel="Creating user..." />
      </div>
    </form>
  );
}
