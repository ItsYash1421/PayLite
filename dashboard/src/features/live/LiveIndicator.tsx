"use client";

import { Badge } from "@/components/ui";
import { useLiveStatus } from "./LiveEventsProvider";

const labels = {
  live: { text: "Live", tone: "success" },
  connecting: { text: "Connecting", tone: "warning" },
  offline: { text: "Reconnecting", tone: "danger" },
} as const;

export function LiveIndicator() {
  const status = useLiveStatus();
  const { text, tone } = labels[status];
  return (
    <Badge tone={tone} dot pulse={status === "live"} className="h-8 px-3">
      <span aria-live="polite">{text}</span>
    </Badge>
  );
}
