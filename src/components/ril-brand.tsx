import Image from "next/image";

import { cn } from "@/lib/utils";

interface RilBrandProps {
  className?: string;
  compact?: boolean;
  mini?: boolean;
  tone?: "light" | "dark";
  subtitle?: string;
}

export function RilBrand({
  className,
  compact = false,
  mini = false,
  tone = "dark",
  subtitle,
}: RilBrandProps) {
  const subtitleColor = tone === "light" ? "text-white/74" : "text-[var(--text-subtle)]";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden",
          mini ? "h-8 w-[142px]" : compact ? "h-11 w-[190px]" : "h-[68px] w-[280px]",
        )}
      >
        <Image
          src="/responsive-logo.png"
          alt="Responsive Industries"
          fill
          sizes={mini ? "150px" : compact ? "210px" : "300px"}
          className="object-contain object-left"
          priority
        />
      </div>

      {subtitle ? (
        <p
          className={cn(
            "min-w-0 text-[0.72rem] font-medium uppercase tracking-[0.24em]",
            subtitleColor,
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
