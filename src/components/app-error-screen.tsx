"use client";

import { useEffect, useMemo } from "react";

interface AppErrorScreenProps {
  error: Error & { digest?: string };
  reset?: () => void;
}

const AUTO_RECOVERY_KEY = "ril-crm-auto-recovery";

export function AppErrorScreen({ error, reset }: AppErrorScreenProps) {
  const shouldAutoRecover = useMemo(() => isRecoverableBrowserLoadError(error), [error]);

  useEffect(() => {
    if (!shouldAutoRecover || typeof window === "undefined") {
      return;
    }

    const marker = `${window.location.pathname}:${error.message}`;
    const lastMarker = window.sessionStorage.getItem(AUTO_RECOVERY_KEY);

    if (lastMarker === marker) {
      return;
    }

    window.sessionStorage.setItem(AUTO_RECOVERY_KEY, marker);

    const timer = window.setTimeout(() => {
      window.location.reload();
    }, 900);

    return () => window.clearTimeout(timer);
  }, [error.message, shouldAutoRecover]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f7] px-4 py-8">
      <div className="w-full max-w-[560px] rounded-[22px] border border-[#d9e2ed] bg-white px-6 py-8 text-center shadow-[0_18px_40px_rgba(16,36,64,0.08)] sm:px-8">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-[#7f90aa]">
          CRM System
        </p>
        <h1 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.04em] text-[#1b2f68]">
          This page could not load
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#66748b]">
          {shouldAutoRecover
            ? "The system is retrying automatically once. If it still does not open, use the buttons below."
            : "The system hit a loading problem. Please try again or return to the previous page."}
        </p>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              if (reset) {
                reset();
                return;
              }

              window.location.reload();
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#102452] px-5 text-sm font-semibold text-white transition hover:bg-[#163266]"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#dbe4ef] bg-[#f8fbff] px-5 text-sm font-semibold text-[#102452] transition hover:bg-[#eef4fb]"
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}

function isRecoverableBrowserLoadError(error: Error) {
  const message = `${error.message} ${"digest" in error && error.digest ? error.digest : ""}`.toLowerCase();

  return (
    message.includes("failed to fetch") ||
    message.includes("loading chunk") ||
    message.includes("chunkloaderror") ||
    message.includes("importing a module script failed") ||
    message.includes("client-side exception") ||
    message.includes("minified react error") ||
    message.includes("networkerror") ||
    message.includes("the server could not finish this request")
  );
}
