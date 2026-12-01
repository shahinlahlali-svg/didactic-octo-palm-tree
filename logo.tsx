import { Clapperboard } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl text-white">
        <Clapperboard className="h-5 w-5" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-[0.18em] text-foreground">
            BELK
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.32em] text-muted-foreground">
            AI Clipper
          </span>
        </span>
      )}
    </div>
  );
}
