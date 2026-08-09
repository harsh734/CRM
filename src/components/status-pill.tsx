import type { LeadPriority, LeadStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StatusPillProps {
  value: LeadStatus | LeadPriority;
  variant?: "status" | "priority";
}

const styles: Record<string, string> = {
  New: "bg-slate-100 text-slate-700",
  Assigned: "bg-blue-100 text-blue-700",
  Contacted: "bg-cyan-100 text-cyan-700",
  "Requirement Confirmed": "bg-amber-100 text-amber-800",
  "Quotation Sent": "bg-indigo-100 text-indigo-700",
  "Follow-up": "bg-orange-100 text-orange-700",
  Won: "bg-emerald-100 text-emerald-700",
  Lost: "bg-rose-100 text-rose-700",
  Closed: "bg-slate-200 text-slate-800",
  Hot: "bg-rose-100 text-rose-700",
  Warm: "bg-amber-100 text-amber-800",
  Cold: "bg-slate-100 text-slate-700",
};

export function StatusPill({ value, variant = "status" }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.03em]",
        styles[value] ?? "bg-slate-100 text-slate-700",
        variant === "priority" && "min-w-14 justify-center",
      )}
    >
      {value}
    </span>
  );
}
