import { AmountText, Avatar, ListItem } from "@/components/ui";
import { formatRelative } from "@/lib/format";
import type { Payment } from "../types";
import { StatusBadge } from "./StatusBadge";

export function paymentTitle(payment: Payment): string {
  return payment.description?.trim() || "Wallet payment";
}

export function PaymentListItem({ payment }: { payment: Payment }) {
  return (
    <ListItem
      href={`/payments/${payment.id}`}
      leading={<Avatar name={paymentTitle(payment)} />}
      title={paymentTitle(payment)}
      subtitle={formatRelative(payment.createdAt)}
      trailing={
        <div className="flex flex-col items-end gap-1">
          <AmountText paise={payment.amountPaise} size="sm" />
          <StatusBadge status={payment.status} />
        </div>
      }
    />
  );
}
