import Link from "next/link";
import { AmountText } from "@/components/ui";
import { formatDateTime, formatRelative, shortId } from "@/lib/format";
import type { Payment } from "../types";
import { paymentTitle } from "./paymentTitle";
import { StatusBadge } from "./StatusBadge";

const columns = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[minmax(0,1fr)_10.5rem_9rem_8rem]";

function PaymentRow({ payment }: { payment: Payment }) {
  return (
    <li className="border-b border-line last:border-b-0">
      <Link href={`/payments/${payment.id}`} className={`${columns} px-5 py-3 transition-colors hover:bg-surface-2`}>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{paymentTitle(payment)}</p>
          <p className="mt-0.5 truncate text-xs text-fg-muted">
            <span className="font-mono">{shortId(payment.id)}</span>
            <span className="md:hidden"> · {formatRelative(payment.createdAt)}</span>
          </p>
        </div>
        <p className="hidden text-[13px] text-fg-muted md:block">{formatDateTime(payment.createdAt)}</p>
        <div className="hidden md:block">
          <StatusBadge status={payment.status} />
        </div>
        <div className="flex flex-col items-end gap-1">
          <AmountText paise={payment.amountPaise} size="sm" />
          {payment.refundedPaise > 0 && (
            <span className="text-xs text-fg-muted">
              <AmountText paise={payment.refundedPaise} sign="minus" className="text-xs font-medium" /> refunded
            </span>
          )}
          <div className="md:hidden">
            <StatusBadge status={payment.status} />
          </div>
        </div>
      </Link>
    </li>
  );
}

type PaymentsTableProps = {
  payments: Payment[];
  header?: boolean;
};

export function PaymentsTable({ payments, header = false }: PaymentsTableProps) {
  return (
    <div>
      {header && (
        <div
          aria-hidden
          className={`${columns} hidden border-b border-line bg-bg px-5 py-2.5 text-[11px] font-semibold tracking-wide text-fg-muted uppercase md:grid`}
        >
          <span>Payment</span>
          <span>Date</span>
          <span>Status</span>
          <span className="text-right">Amount</span>
        </div>
      )}
      <ul>
        {payments.map((payment) => (
          <PaymentRow key={payment.id} payment={payment} />
        ))}
      </ul>
    </div>
  );
}
