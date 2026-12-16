import { Check, CircleDot, MessageSquare, X } from "lucide-react";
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

function EventIcon({ event }: { event: PaymentEvent }) {
  const failed = event.toStatus === "FAILED";
  const done = event.type === "STATUS_CHANGED" && !failed;
  return (
    <span
      className={cn(
        "relative z-10 inline-flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-surface",
        failed && "bg-danger-soft text-danger",
        done && "bg-success-soft text-success",
        !failed && !done && "bg-accent-soft text-accent",
      )}
    >
      {failed ? (
        <X className="size-4" />
      ) : done ? (
        <Check className="size-4" />
      ) : event.type === "NOTE" ? (
        <MessageSquare className="size-4" />
      ) : (
        <CircleDot className="size-4" />
      )}
    </span>
  );
}

export function PaymentTimeline({ events }: { events: PaymentEvent[] }) {
  return (
    <ol className="relative flex flex-col gap-6">
      <span aria-hidden className="absolute top-4 bottom-4 left-4 w-px bg-line" />
      {events.map((event) => (
        <li key={event.sequence} className="flex gap-4 animate-rise">
          <EventIcon event={event} />
          <div className="min-w-0 pt-1">
            <p className="text-sm font-semibold">
              {eventTitle(event)}
              {event.amountPaise != null && event.type === "STATUS_CHANGED" && (
                <span className="ml-2 font-normal text-fg-muted tabular">{formatPaise(event.amountPaise)}</span>
              )}
            </p>
            {event.detail && <p className="mt-0.5 text-sm text-fg-muted">{event.detail}</p>}
            <p className="mt-1 text-xs text-fg-muted">{formatDateTime(event.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
