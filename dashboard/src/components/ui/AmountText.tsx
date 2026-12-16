import { cn } from "@/lib/cn";
import { splitPaise } from "@/lib/format";

type Size = "sm" | "md" | "lg" | "hero";

const sizes: Record<Size, string> = {
  sm: "text-sm font-semibold",
  md: "text-base font-semibold",
  lg: "text-2xl font-semibold tracking-tight",
  hero: "text-hero font-semibold",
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
    <span className={cn("tabular whitespace-nowrap", sizes[size], className)}>
      {prefix}₹{whole}.{fraction}
    </span>
  );
}
