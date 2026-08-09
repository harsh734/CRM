"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

import { DashboardCopilot } from "@/components/dashboard-copilot";
import { LogoutButton } from "@/components/logout-button";
import { RilBrand } from "@/components/ril-brand";
import { NAV_ITEMS } from "@/lib/constants";
import type { AppRole, LeadScope } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AppShellProps {
  canImport: boolean;
  children: React.ReactNode;
  leadScope: LeadScope;
  role: AppRole;
  userEmail: string;
  userFullName: string;
}

export function AppShell({
  canImport,
  children,
  leadScope,
  role,
  userEmail,
  userFullName,
}: AppShellProps) {
  const isSandbox = process.env.NEXT_PUBLIC_CRM_SANDBOX_MODE === "true";
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = NAV_ITEMS.filter((item) => {
    if (item.href === "/users") return role === "super_admin";
    if (item.href === "/imports") return canImport;
    if (item.href === "/leads") {
      return leadScope === "all" || leadScope === "domestic" || leadScope === "standard";
    }
    if (item.href === "/dashloc") {
      return leadScope === "all" || leadScope === "domestic" || leadScope === "standard";
    }
    if (item.href === "/indiamart") {
      return leadScope === "all" || leadScope === "domestic" || leadScope === "indiamart";
    }
    if (item.href === "/export-leads") return leadScope === "all" || leadScope === "export";
    if (item.href === "/won-leads") return true;
    return true;
  });

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const prefetchRoute = (href: string) => {
    if (pathname !== href) {
      router.prefetch(href);
    }
  };

  return (
    <div className="page-shell-bg min-h-screen px-2.5 py-2.5 sm:px-3 sm:py-3 lg:px-4 lg:py-4">
      <div className="mx-auto max-w-[1760px]">
        {isSandbox ? (
          <div className="glass-panel mb-2.5 rounded-2xl px-4 py-3 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-[#8e5a10]">
            Local design sandbox · fictional mock data · not connected to the live CRM
          </div>
        ) : null}
        {mobileMenuOpen ? (
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 z-30 bg-[#07142a66] backdrop-blur-[2px] lg:hidden"
            onClick={closeMobileMenu}
          />
        ) : null}

        <div className="glass-panel-strong rounded-[28px]">
          <header className="relative border-b border-white/50 px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
            <div className="flex items-center justify-between gap-4 lg:flex-wrap xl:flex-nowrap">
              <div className="flex items-center">
                <RilBrand mini />
              </div>

              <div className="hidden lg:ml-auto lg:flex lg:items-center lg:justify-end lg:gap-3">
                <nav className="glass-panel flex items-center gap-2 rounded-2xl p-1.5">
                  {navItems.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onFocus={() => prefetchRoute(item.href)}
                        onMouseEnter={() => prefetchRoute(item.href)}
                        className={cn(
                          "rounded-xl border px-4 py-2 text-sm font-semibold transition",
                          active
                            ? "border-white/70 bg-white/90 text-[#102452] shadow-[0_10px_24px_rgba(16,36,82,0.1)]"
                            : "border-transparent text-[#5d708a] hover:bg-white/75 hover:text-[#102452]",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="flex items-center gap-2">
                  <Link
                    href="/account/password"
                    title={`Change password for ${userEmail}`}
                    className="hidden min-w-0 max-w-[240px] rounded-xl px-3 py-2 transition hover:bg-white/65 lg:block"
                  >
                    <p className="truncate text-sm font-semibold text-[#102452]">{userFullName}</p>
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#7286a7]">
                      Change password
                    </p>
                  </Link>
                  <LogoutButton variant="light" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((current) => !current)}
                aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-white/80 text-[#102452] shadow-[0_10px_25px_rgba(16,36,64,0.08)] transition hover:bg-white lg:hidden"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>

            {mobileMenuOpen ? (
              <div className="glass-panel absolute left-4 right-4 top-[calc(100%-0.4rem)] z-40 rounded-[20px] p-3 lg:hidden">
                <div className="space-y-1.5">
                  {navItems.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMobileMenu}
                        onFocus={() => prefetchRoute(item.href)}
                        onTouchStart={() => prefetchRoute(item.href)}
                        className={cn(
                          "block rounded-2xl border px-4 py-3 text-sm font-semibold transition",
                          active
                            ? "border-[#cfe0f5] bg-white text-[#102452] shadow-[0_8px_18px_rgba(16,36,82,0.06)]"
                            : "border-transparent bg-[#f7faff] text-[#304867] hover:bg-[#eef4fb]",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-3 rounded-[18px] border border-[#e1e8f1] bg-[#f8fbff] p-3">
                  <Link href="/account/password" onClick={closeMobileMenu} className="block rounded-xl p-1">
                    <p className="text-sm font-semibold text-[#102452]">{userFullName}</p>
                    <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#7286a7]">
                      Change password
                    </p>
                  </Link>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <LogoutButton variant="light" />
                  </div>
                </div>
              </div>
            ) : null}
          </header>

          <main className="px-3 py-3 sm:px-4 sm:py-4 lg:px-6 lg:py-5">{children}</main>
        </div>
      </div>

      <DashboardCopilot leadScope={leadScope} role={role} />
    </div>
  );
}
