import { DataTable, type Column } from "@/components/ui";
import { formatDateTime, formatRelative, plural } from "@/lib/format";
import { EVENT_LABELS, isWaiting, responseLabel } from "../labels";
import type { WebhookDelivery } from "../types";
import { DeliveryStatusBadge } from "./DeliveryStatusBadge";

function nextStep(delivery: WebhookDelivery): string {
  if (isWaiting(delivery.status) && delivery.nextAttemptAt) {
    const next = `next try ${formatRelative(delivery.nextAttemptAt)}`;
    return delivery.attempts > 0 ? `${responseLabel(delivery)} · ${next}` : `Queued · ${next}`;
  }
  return `${plural(delivery.attempts, "attempt")} · ${responseLabel(delivery)}`;
}

const columns: Column<WebhookDelivery>[] = [
  {
    header: "Event",
    mobile: "primary",
    cell: (delivery) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{EVENT_LABELS[delivery.eventType]}</p>
        <p className="mt-0.5 truncate font-mono text-xs text-fg-muted">{delivery.endpointUrl ?? delivery.endpointId}</p>
      </div>
    ),
  },
  {
    header: "Last response",
    width: "15rem",
    cell: (delivery) => <span className="text-[13px] text-fg-muted">{nextStep(delivery)}</span>,
  },
  {
    header: "Created",
    width: "11rem",
    cell: (delivery) => <span className="text-[13px] text-fg-muted">{formatDateTime(delivery.createdAt)}</span>,
  },
  {
    header: "Status",
    width: "7rem",
    align: "right",
    mobile: "trailing",
    cell: (delivery) => <DeliveryStatusBadge status={delivery.status} />,
  },
];

type DeliveriesTableProps = {
  deliveries: WebhookDelivery[];
  onSelect: (delivery: WebhookDelivery) => void;
};

export function DeliveriesTable({ deliveries, onSelect }: DeliveriesTableProps) {
  return <DataTable rows={deliveries} columns={columns} rowKey={(delivery) => delivery.id} onSelect={onSelect} />;
}
