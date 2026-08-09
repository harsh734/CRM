interface StatCardProps {
  label: string;
  value: number;
  detail?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  badge?: string;
  accentGradient?: string;
  icon?: React.ReactNode;
}

export function StatCard({
  label,
  value,
  detail,
  trend,
  badge,
  accentGradient = "from-[#1b4e86] to-[#44a7ff]",
  icon,
}: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-white/70 bg-white/70 p-5 shadow-[0_14px_28px_rgba(13,27,42,0.06)] transition-all hover:border-white/80 hover:bg-white/75 hover:shadow-[0_20px_40px_rgba(13,27,42,0.1)]">
      {/* Accent bar */}
      <div className={`h-2.5 w-16 rounded-full bg-gradient-to-r ${accentGradient}`} />

      {/* Icon (top right) */}
      {icon && <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-15 transition">{icon}</div>}

      {/* Badge */}
      {badge && (
        <div className="absolute right-4 top-4">
          <span className="rounded-full border border-white/80 bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#46617f]">
            {badge}
          </span>
        </div>
      )}

      {/* Main value */}
      <div className="mt-6 flex items-baseline gap-2">
        <div className="text-4xl font-bold tracking-[-0.06em] text-[var(--text-main)]">{value}</div>

        {/* Trend indicator */}
        {trend && (
          <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${trend.isPositive ? "bg-green-100/60 text-green-700" : "bg-red-100/60 text-red-700"}`}>
            <span>{trend.isPositive ? "↑" : "↓"}</span>
            <span>{Math.abs(trend.value)}%</span>
          </div>
        )}
      </div>

      {/* Label */}
      <div className="mt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#65768a]">
        {label}
      </div>

      {/* Detail (optional) */}
      {detail && (
        <div className="mt-2 text-xs text-[var(--text-subtle)]">
          {detail}
        </div>
      )}
    </div>
  );
}
