"use client";

import { cn } from "@/lib/cn";
import { useLiveStatus } from "./LiveEventsProvider";

const labels = {
  live: { text: "Live", dot: "bg-success" },
  connecting: { text: "Connecting", dot: "bg-warning" },
  offline: { text: "Reconnecting", dot: "bg-danger" },
} as const;

export function LiveIndicator() {
  const status = useLiveStatus();
  const { text, dot } = labels[status];
  return (
    <span className="mr-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted">
      <span className={cn("size-2 rounded-full", dot)} />
      <span aria-live="polite">{text}</span>
    </span>
  );
}
