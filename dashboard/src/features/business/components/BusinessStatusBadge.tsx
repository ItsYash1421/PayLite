import { Badge } from "@/components/ui";
import { MERCHANT_STATUS } from "../labels";
import type { MerchantStatus } from "../types";

export function BusinessStatusBadge({ status }: { status: MerchantStatus }) {
  const { label, tone } = MERCHANT_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}
