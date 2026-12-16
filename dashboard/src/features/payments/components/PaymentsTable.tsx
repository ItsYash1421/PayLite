"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AmountText, Avatar } from "@/components/ui";
import { formatDateTime, shortId } from "@/lib/format";
import type { Payment } from "../types";
import { PaymentListItem, paymentTitle } from "./PaymentListItem";
import { StatusBadge } from "./StatusBadge";

export function PaymentsTable({ payments }: { payments: Payment[] }) {
  const router = useRouter();
  return (
    <>
      <ul className="flex flex-col md:hidden">
        {payments.map((payment) => (
          <li key={payment.id}>
            <PaymentListItem payment={payment} />
          </li>
        ))}
      </ul>
      <table className="hidden w-full text-left md:table">
        <thead>
          <tr className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
            <th className="px-3 pb-3 font-semibold">Payment</th>
            <th className="px-3 pb-3 font-semibold">Status</th>
            <th className="px-3 pb-3 font-semibold">Date</th>
            <th className="px-3 pb-3 text-right font-semibold">Amount</th>
            <th className="w-8 pb-3" />
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr
              key={payment.id}
              onClick={() => router.push(`/payments/${payment.id}`)}
              className="group cursor-pointer border-t border-line transition-colors hover:bg-surface-2"
            >
              <td className="px-3 py-3.5">
                <Link
                  href={`/payments/${payment.id}`}
                  onClick={(event) => event.stopPropagation()}
                  className="flex items-center gap-3 rounded-control"
                >
                  <Avatar name={paymentTitle(payment)} size="sm" />
                  <span>
                    <span className="block text-sm font-semibold">{paymentTitle(payment)}</span>
                    <span className="font-mono text-xs text-fg-muted">{shortId(payment.id)}</span>
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3.5">
                <StatusBadge status={payment.status} />
              </td>
              <td className="px-3 py-3.5 text-sm text-fg-muted">{formatDateTime(payment.createdAt)}</td>
              <td className="px-3 py-3.5 text-right">
                <AmountText paise={payment.amountPaise} size="sm" />
                {payment.refundedPaise > 0 && (
                  <span className="block text-xs text-fg-muted">
                    <AmountText paise={payment.refundedPaise} size="sm" sign="minus" className="text-xs" /> refunded
                  </span>
                )}
              </td>
              <td className="pr-3 text-fg-muted">
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
