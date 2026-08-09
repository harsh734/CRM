"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileSpreadsheet,
  Gauge,
  MapPinned,
  Users,
} from "lucide-react";

import { NAV_ITEMS } from "@/lib/constants";
import type { AppRole } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  collapsed?: boolean;
  mode?: "panel" | "rail";
  onNavigate?: () => void;
  role: AppRole;
}

const NAV_ICONS = {
  "/dashboard": Gauge,
  "/leads": ClipboardList,
  "/dashloc": MapPinned,
  "/imports": FileSpreadsheet,
  "/users": Users,
} as const;

export function SidebarNav({
  collapsed = false,
  mode = collapsed ? "rail" : "panel",
  onNavigate,
  role,
}: SidebarNavProps) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => {
    if (item.href === "/users") return role === "super_admin";
    if (item.href === "/imports") return role !== "sales_user" && role !== "viewer";
    return true;
  });

  return (
    <nav className={cn(mode === "rail" ? "space-y-2" : "space-y-1.5")}>
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = NAV_ICONS[item.href as keyof typeof NAV_ICONS];

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              mode === "panel"
                ? "group relative flex items-center gap-3 rounded-[18px] px-3 py-2.5 text-[15px] font-medium transition-[background-color,color,transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#15243a]"
                : "group relative flex items-center justify-center rounded-[22px] px-2 py-2.5 text-sm transition-[background-color,color,transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102452]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
              mode === "panel" &&
                (active
                  ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "text-white/68 hover:bg-white/6 hover:text-white hover:translate-x-0.5"),
              mode === "rail" &&
                (active
                  ? "bg-[#edf4fb] text-[#102452] shadow-[0_14px_28px_rgba(16,36,82,0.08)]"
                  : "text-[#5d708a] hover:-translate-y-0.5 hover:bg-[#f4f8fc] hover:text-[#102452]"),
            )}
            title={mode === "rail" ? item.label : undefined}
          >
            <span
              aria-hidden="true"
              className={cn(
                mode === "panel"
                  ? "absolute left-2 top-1/2 h-8 w-1 -translate-y-1/2 rounded-full bg-[#dbe7ff] opacity-0 transition-opacity duration-300"
                  : "absolute bottom-1.5 left-1/2 h-1 w-6 -translate-x-1/2 rounded-full bg-[#102452] opacity-0 transition-opacity duration-300",
                active && "opacity-100",
              )}
            />
            <span
              className={cn(
                mode === "panel"
                  ? "inline-flex h-9 w-9 items-center justify-center rounded-[14px] border transition-[background-color,color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : "inline-flex h-11 w-11 items-center justify-center rounded-[16px] border bg-white transition-[background-color,color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                mode === "panel" &&
                  (active
                    ? "border-white/10 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "border-white/8 bg-white/[0.04] text-white/60 group-hover:border-white/12 group-hover:bg-white/8 group-hover:text-white"),
                mode === "rail" &&
                  (active
                    ? "border-[#d4e0ee] bg-[#edf4fb] text-[#102452] shadow-[0_12px_24px_rgba(16,36,82,0.08)]"
                    : "border-[#dfe8f4] text-[#627799] shadow-[0_8px_20px_rgba(14,32,63,0.06)] group-hover:border-[#c8d6e8] group-hover:bg-[#f3f7fc] group-hover:text-[#102452]"),
              )}
            >
              <Icon size={18} strokeWidth={2.1} />
            </span>
            <span
              className={cn(
                "flex-1 truncate transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                mode === "rail" && "hidden",
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
