import { formatDateTime } from "@/lib/format";
import { EVENT_LABELS } from "../filters";
import type { MerchantEvent } from "../types";

export function HistoryList({ events }: { events: MerchantEvent[] }) {
  return (
    <ol className="flex flex-col">
      {events.map((event, index) => (
        <li key={`${event.type}-${event.createdAt}`} className="relative flex gap-3 pb-4 last:pb-0">
          {index < events.length - 1 && <span aria-hidden className="absolute top-3 left-[4.5px] h-full w-px bg-line" />}
          <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-accent bg-surface" />
          <div className="min-w-0">
            <p className="text-[13px] font-medium">
              {EVENT_LABELS[event.type]}
              {event.actorName && <span className="font-normal text-fg-muted"> · {event.actorName}</span>}
            </p>
            {event.note && <p className="mt-0.5 text-xs text-fg">&ldquo;{event.note}&rdquo;</p>}
            <p className="mt-0.5 text-xs text-fg-muted">{formatDateTime(event.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
