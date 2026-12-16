import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block animate-shimmer rounded-control bg-[linear-gradient(90deg,var(--gp-surface-2)_25%,var(--gp-line)_50%,var(--gp-surface-2)_75%)] bg-[length:200%_100%]",
        className,
      )}
    />
  );
}
