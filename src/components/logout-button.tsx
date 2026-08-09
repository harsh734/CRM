import { LogOut } from "lucide-react";

import { logoutAction } from "@/lib/actions/auth-actions";

interface LogoutButtonProps {
  compact?: boolean;
  variant?: "dark" | "light";
}

export function LogoutButton({ compact = false, variant = "dark" }: LogoutButtonProps) {
  const classes =
    variant === "light"
      ? compact
        ? "inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#dbe4ef] bg-white text-[#102452] transition hover:-translate-y-0.5 hover:bg-[#f6f9fd]"
        : "inline-flex h-10 items-center justify-center rounded-xl border border-[#dbe4ef] bg-white px-4 text-sm font-semibold text-[#102452] transition hover:bg-[#f6f9fd]"
      : compact
        ? "inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/8 text-white transition hover:-translate-y-0.5 hover:bg-white/12"
        : "inline-flex h-11 items-center justify-center rounded-xl border border-white/10 bg-white/6 px-4 text-sm font-semibold text-white transition hover:bg-white/12";

  return (
    <form action={logoutAction}>
      <button
        type="submit"
        aria-label="Sign out"
        className={classes}
        title={compact ? "Sign out" : undefined}
      >
        <span className="inline-flex items-center gap-2">
          <LogOut size={16} />
          {compact ? null : <span>Sign out</span>}
        </span>
      </button>
    </form>
  );
}
