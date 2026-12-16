import { cn } from "@/lib/cn";
import { formatDateTime, formatPaise } from "@/lib/format";
import { STATUS_META } from "../status";
import type { PaymentEvent } from "../types";

function eventTitle(event: PaymentEvent): string {
  if (event.type === "CREATED") {
    return "Payment created";
  }
  if (event.type === "NOTE") {
    return "Note";
  }
  return event.toStatus ? STATUS_META[event.toStatus].label : "Status changed";
}

const dotTone = {
  success: "bg-success",
  danger: "bg-danger",
  warning: "bg-warning",
  info: "bg-info",
  accent: "bg-accent",
  neutral: "bg-fg-muted",
} as const;

function dotFor(event: PaymentEvent): string {
  if (event.type !== "STATUS_CHANGED" || !event.toStatus) {
    return dotTone.neutral;
  }
  return dotTone[STATUS_META[event.toStatus].tone];
}

export function PaymentTimeline({ events }: { events: PaymentEvent[] }) {
  const newestFirst = [...events].reverse();
  return (
    <ol className="relative flex flex-col gap-5">
      <span aria-hidden className="absolute top-2 bottom-2 left-[4.5px] w-px bg-line" />
      {newestFirst.map((event) => (
        <li key={event.sequence} className="relative flex gap-3">
          <span className={cn("relative mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-surface", dotFor(event))} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold">
              {eventTitle(event)}
              {event.amountPaise != null && event.type === "STATUS_CHANGED" && (
                <span className="ml-1.5 font-normal text-fg-muted tabular">{formatPaise(event.amountPaise)}</span>
              )}
            </p>
            {event.detail && <p className="mt-0.5 text-xs text-fg-muted">{event.detail}</p>}
            <p className="mt-0.5 text-xs text-fg-muted">{formatDateTime(event.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
