import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

type AvatarProps = {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = { sm: "size-8 text-xs", md: "size-9 text-[13px]", lg: "size-11 text-sm" };

export function Avatar({ name, size = "md", className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent-strong",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
