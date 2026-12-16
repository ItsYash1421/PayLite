import { cn } from "@/lib/cn";
import { splitPaise } from "@/lib/format";

type Size = "sm" | "md" | "lg" | "hero";

const sizes: Record<Size, { whole: string; fraction: string }> = {
  sm: { whole: "text-sm font-semibold", fraction: "text-xs" },
  md: { whole: "text-lg font-semibold", fraction: "text-sm" },
  lg: { whole: "text-3xl font-bold tracking-tight font-display", fraction: "text-lg" },
  hero: { whole: "text-hero font-bold font-display", fraction: "text-2xl" },
};

type AmountTextProps = {
  paise: number;
  size?: Size;
  sign?: "auto" | "plus" | "minus";
  className?: string;
};

export function AmountText({ paise, size = "md", sign = "auto", className }: AmountTextProps) {
  const { whole, fraction, negative } = splitPaise(paise);
  const prefix = sign === "plus" ? "+" : sign === "minus" || negative ? "−" : "";
  return (
    <span className={cn("tabular inline-flex items-baseline whitespace-nowrap", className)}>
      <span className={sizes[size].whole}>
        {prefix}₹{whole}
      </span>
      <span className={cn("font-medium opacity-60", sizes[size].fraction)}>.{fraction}</span>
    </span>
  );
}
