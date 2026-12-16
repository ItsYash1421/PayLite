import { Badge } from "@/components/ui";
import { STATUS_META } from "../status";
import type { PaymentStatus } from "../types";

export function StatusBadge({ status }: { status: PaymentStatus }) {
  const { label, tone } = STATUS_META[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}
