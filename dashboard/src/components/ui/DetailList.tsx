import type { ReactNode } from "react";

type DetailListProps = {
  items: [label: string, value: ReactNode][];
};

export function DetailList({ items }: DetailListProps) {
  return (
    <dl className="divide-y divide-line">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-6 py-2.5">
          <dt className="shrink-0 text-[13px] text-fg-muted">{label}</dt>
          <dd className="min-w-0 text-right text-[13px] font-medium break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
