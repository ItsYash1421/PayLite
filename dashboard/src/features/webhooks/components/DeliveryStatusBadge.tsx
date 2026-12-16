import { Badge } from "@/components/ui";
import { DELIVERY_STATUS } from "../labels";
import type { DeliveryStatus } from "../types";

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const { label, tone } = DELIVERY_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}
