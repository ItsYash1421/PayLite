import { Zap } from "lucide-react";
import { cn } from "@/lib/cn";

export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-xl",
          inverted ? "bg-white text-accent" : "glow text-white",
        )}
      >
        <Zap className="size-5" fill="currentColor" />
      </span>
      <span className={cn("font-display text-xl font-bold tracking-tight", inverted && "text-white")}>
        GenzPay
      </span>
    </span>
  );
}
