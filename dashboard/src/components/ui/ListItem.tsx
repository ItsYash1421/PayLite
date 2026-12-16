import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ListItemProps = {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  className?: string;
};

export function ListItem({ leading, title, subtitle, trailing, href, className }: ListItemProps) {
  const content = (
    <>
      {leading}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{title}</div>
        {subtitle && <div className="mt-0.5 truncate text-xs text-fg-muted">{subtitle}</div>}
      </div>
      {trailing && <div className="shrink-0 text-right">{trailing}</div>}
    </>
  );
  const classes = cn("flex items-center gap-3 rounded-2xl px-3 py-3", className);
  if (href) {
    return (
      <Link href={href} className={cn(classes, "transition-colors hover:bg-surface-2")}>
        {content}
      </Link>
    );
  }
  return <div className={classes}>{content}</div>;
}
