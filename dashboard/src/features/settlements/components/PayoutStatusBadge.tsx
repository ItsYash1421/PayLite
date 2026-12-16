import { Badge } from "@/components/ui";
import { PAYOUT_STATUS } from "../status";
import type { PayoutStatus } from "../types";

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  const { label, tone } = PAYOUT_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}
