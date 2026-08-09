"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction } from "@/lib/actions/auth-actions";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, undefined);

  return (
    <form action={action} className="space-y-5 sm:space-y-6">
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

      <div className="space-y-2">
        <label className="text-[0.74rem] font-medium uppercase tracking-[0.12em] text-[#233c74]" htmlFor="password">
          Password
        </label>
        <PasswordInput
          id="password"
          name="password"
          required
          className="field h-[3.25rem] border-[#d7deea] px-4 text-base shadow-[0_4px_14px_rgba(11,19,56,0.06)] sm:h-14"
          placeholder="Enter your password"
        />
        {state?.fieldErrors?.password ? (
          <p className="text-sm text-rose-600">{state.fieldErrors.password[0]}</p>
        ) : null}
        <div className="pt-1 text-right">
          <Link href="/forgot-password" className="text-sm font-semibold text-[#102452] hover:text-[#1767b1]">
            Forgot password?
          </Link>
        </div>
      </div>

      {state?.error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p> : null}

      <SubmitButton
        label="Sign in to Dashboard"
        pendingLabel="Signing in..."
        className="mt-2 h-[3.25rem] w-full rounded-xl bg-[#0b1338] text-base font-semibold hover:bg-[#101a4a] sm:h-14"
      />
    </form>
  );
}
