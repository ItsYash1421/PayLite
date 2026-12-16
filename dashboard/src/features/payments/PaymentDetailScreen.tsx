"use client";

import { ArrowLeft, RotateCcw, SearchX } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AmountText, Button, Card, CardHeader, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { canRefund } from "@/features/auth/types";
import { useMe } from "@/features/auth/hooks";
import { isApiError } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { PaymentTimeline } from "./components/PaymentTimeline";
import { paymentTitle } from "./components/paymentTitle";
import { RefundSheet } from "./components/RefundSheet";
import { StatusBadge } from "./components/StatusBadge";
import { usePayment } from "./hooks";
import type { PaymentDetail } from "./types";

const layout = "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]";

function BackLink() {
  return (
    <Link
      href="/payments"
      className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted transition-colors hover:text-fg"
    >
      <ArrowLeft className="size-4" />
      Payments
    </Link>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}

export function PaymentDetailScreen({ paymentId }: { paymentId: string }) {
  const detail = usePayment(paymentId);

  if (detail.isPending) {
    return (
      <>
        <BackLink />
        <div className={layout}>
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </>
    );
  }

  if (detail.isError) {
    return (
      <>
        <BackLink />
        <Card>
          {isApiError(detail.error) && detail.error.status === 404 ? (
            <EmptyState
              icon={<SearchX className="size-5" />}
              title="Payment not found"
              description="It may belong to another merchant, or the link is wrong."
            />
          ) : (
            <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
          )}
        </Card>
      </>
    );
  }

  return <PaymentDetailView detail={detail.data} />;
}

function PaymentDetailView({ detail }: { detail: PaymentDetail }) {
  const { payment, timeline, refunds } = detail;
  const me = useMe();
  const [refundOpen, setRefundOpen] = useState(false);
  const refundable = canRefund(me.data) && payment.refundablePaise > 0;
  const feeKept = payment.feePaise - payment.feeRefundedPaise;

  return (
    <>
      <BackLink />
      <div className={layout}>
        <Card className="px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-[13px] font-medium text-fg-muted">{paymentTitle(payment)}</h2>
              <AmountText paise={payment.amountPaise} size="hero" className="mt-1 block" />
              <div className="mt-2">
                <StatusBadge status={payment.status} />
              </div>
            </div>
            {refundable && (
              <Button icon={<RotateCcw className="size-4" />} onClick={() => setRefundOpen(true)}>
                Refund
              </Button>
            )}
          </div>
          <dl className="mt-5 divide-y divide-line border-t border-line">
            <Row label="Payment ID">
              <span className="font-mono text-xs break-all">{payment.id}</span>
            </Row>
            <Row label="Created">{formatDateTime(payment.createdAt)}</Row>
            <Row label="Method">GenzPay wallet</Row>
            {payment.failureMessage && <Row label="Failure">{payment.failureMessage}</Row>}
            <Row label="Amount">
              <AmountText paise={payment.amountPaise} className="text-[13px] font-medium" />
            </Row>
            <Row label="GenzPay fee">
              <AmountText paise={feeKept} sign="minus" className="text-[13px] font-medium" />
            </Row>
            <Row label="Refunded">
              <AmountText
                paise={payment.refundedPaise}
                sign={payment.refundedPaise > 0 ? "minus" : "auto"}
                className="text-[13px] font-medium"
              />
            </Row>
            <Row label="You keep">
              <AmountText paise={payment.amountPaise - payment.refundedPaise - feeKept} size="sm" className="text-success" />
            </Row>
          </dl>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title="Timeline" />
            <PaymentTimeline events={timeline} />
          </Card>
          {refunds.length > 0 && (
            <Card padded={false}>
              <CardHeader title="Refunds" subtitle={`${refunds.length} so far`} className="mb-0 px-5 pt-5 pb-3" />
              <ul>
                {refunds.map((refund) => (
                  <li key={refund.id} className="flex items-center justify-between gap-4 border-t border-line px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{refund.reason ?? "Refund"}</p>
                      <p className="text-xs text-fg-muted">{formatDateTime(refund.createdAt)}</p>
                    </div>
                    <AmountText paise={refund.amountPaise} size="sm" sign="minus" />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {refundable && (
        <RefundSheet key={payment.refundablePaise} payment={payment} open={refundOpen} onClose={() => setRefundOpen(false)} />
      )}
    </>
  );
}
