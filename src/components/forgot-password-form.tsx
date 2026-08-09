"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { requestPasswordResetAction } from "@/lib/actions/auth-actions";
import { SubmitButton } from "@/components/submit-button";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordResetAction, undefined);
  const [appUrl] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));

  return (
    <form action={action} className="space-y-5 sm:space-y-6">
      <input type="hidden" name="appUrl" value={appUrl} />

      <div className="space-y-2">
        <label className="text-[0.74rem] font-medium uppercase tracking-[0.12em] text-[#233c74]" htmlFor="email">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="field h-[3.25rem] border-[#d7deea] px-4 text-base shadow-[0_4px_14px_rgba(11,19,56,0.06)] sm:h-14"
          placeholder="name@responsiveindustries.com"
        />
        {state?.fieldErrors?.email ? (
          <p className="text-sm text-rose-600">{state.fieldErrors.email[0]}</p>
        ) : null}
      </div>

      {state?.error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p> : null}
      {state?.success ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{state.success}</p>
      ) : null}

      <SubmitButton
        label="Send reset link"
        pendingLabel="Sending link..."
        className="mt-2 h-[3.25rem] w-full rounded-xl bg-[#0b1338] text-base font-semibold hover:bg-[#101a4a] sm:h-14"
      />

      <div className="pt-1 text-sm text-[#60708d]">
        <Link href="/login" className="font-semibold text-[#102452] hover:text-[#1767b1]">
          Back to sign in
        </Link>
      </div>
    </form>
  );
}
