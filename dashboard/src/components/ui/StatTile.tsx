import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui";

type StatTileProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
};

export function StatTile({ label, value, hint, loading = false }: StatTileProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1 bg-surface px-5 py-4">
      <p className="text-[13px] font-medium text-fg-muted">{label}</p>
      {loading ? <Skeleton className="my-1 h-7 w-28" /> : <div className="text-2xl font-semibold tracking-tight tabular">{value}</div>}
      {hint && <p className="text-xs text-fg-muted">{hint}</p>}
    </div>
  );
}
