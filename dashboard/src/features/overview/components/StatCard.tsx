import type { ReactNode } from "react";
import { Card, Skeleton } from "@/components/ui";

type StatCardProps = {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
};

export function StatCard({ icon, label, value, hint, loading = false }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-4 animate-rise">
      <div className="flex items-center gap-2 text-sm font-semibold text-fg-muted">
        <span className="inline-flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
          {icon}
        </span>
        {label}
      </div>
      {loading ? (
        <Skeleton className="h-9 w-32" />
      ) : (
        <div className="font-display text-3xl font-bold tracking-tight tabular">{value}</div>
      )}
      {hint && <p className="text-xs text-fg-muted">{hint}</p>}
    </Card>
  );
}
