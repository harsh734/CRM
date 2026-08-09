"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";

import { resetPasswordAction } from "@/lib/actions/auth-actions";
import { PasswordInput } from "@/components/password-input";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { SubmitButton } from "@/components/submit-button";

type RecoveryState = "checking" | "ready" | "missing";

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, undefined);
  const [recoveryState, setRecoveryState] = useState<RecoveryState>("checking");
  const fieldErrors = state?.fieldErrors ?? {};

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;
    let fallbackTimer: number | null = null;

    const syncSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (session) {
        setRecoveryState("ready");
        return;
      }

      fallbackTimer = window.setTimeout(() => {
        if (active) {
          setRecoveryState("missing");
        }
      }, 1200);
    };

    void syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }

      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session) || (event === "INITIAL_SESSION" && session)) {
        setRecoveryState("ready");
        return;
      }

      if (!session) {
        setRecoveryState("missing");
      }
    });

    return () => {
      active = false;
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
      }
      subscription.unsubscribe();
    };
  }, []);

  const isReady = recoveryState === "ready";

  return (
    <form action={action} className="space-y-5 sm:space-y-6">
      {recoveryState === "checking" ? (
        <p className="rounded-xl bg-[#f7faff] px-4 py-3 text-sm text-[#55697f]">
          Verifying your reset link and preparing a secure password session...
        </p>
      ) : null}

      {recoveryState === "missing" ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This page needs a valid reset link from email. Request a fresh link and open it from your inbox.
        </p>
      ) : null}

      <div className="space-y-2">
        <label className="text-[0.74rem] font-medium uppercase tracking-[0.12em] text-[#233c74]" htmlFor="newPassword">
          New password
        </label>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          required
          minLength={8}
          autoComplete="new-password"
          disabled={!isReady}
          className="field h-[3.25rem] border-[#d7deea] px-4 text-base shadow-[0_4px_14px_rgba(11,19,56,0.06)] disabled:bg-[#f4f7fb] sm:h-14"
          placeholder="Set a new password"
        />
        {fieldErrors.newPassword?.[0] ? (
          <p className="text-sm text-rose-600">{fieldErrors.newPassword[0]}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="text-[0.74rem] font-medium uppercase tracking-[0.12em] text-[#233c74]" htmlFor="confirmPassword">
          Confirm new password
        </label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          required
          minLength={8}
          autoComplete="new-password"
          disabled={!isReady}
          className="field h-[3.25rem] border-[#d7deea] px-4 text-base shadow-[0_4px_14px_rgba(11,19,56,0.06)] disabled:bg-[#f4f7fb] sm:h-14"
          placeholder="Re-enter your new password"
        />
        {fieldErrors.confirmPassword?.[0] ? (
          <p className="text-sm text-rose-600">{fieldErrors.confirmPassword[0]}</p>
        ) : null}
      </div>

      {state?.error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p> : null}

      <SubmitButton
        label="Save new password"
        pendingLabel="Saving password..."
        className="mt-2 h-[3.25rem] w-full rounded-xl bg-[#0b1338] text-base font-semibold hover:bg-[#101a4a] sm:h-14"
      />

      <div className="pt-1 text-sm text-[#60708d]">
        <Link href="/forgot-password" className="font-semibold text-[#102452] hover:text-[#1767b1]">
          Request another reset link
        </Link>
      </div>
    </form>
  );
}
