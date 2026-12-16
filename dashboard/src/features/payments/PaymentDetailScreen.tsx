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
import { paymentTitle } from "./components/PaymentListItem";
import { RefundSheet } from "./components/RefundSheet";
import { StatusBadge } from "./components/StatusBadge";
import { usePayment } from "./hooks";
import type { PaymentDetail } from "./types";

function BackLink() {
  return (
    <Link
      href="/payments"
      className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
    >
      <ArrowLeft className="size-4" />
      Payments
    </Link>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export function PaymentDetailScreen({ paymentId }: { paymentId: string }) {
  const detail = usePayment(paymentId);

  if (detail.isPending) {
    return (
      <>
        <BackLink />
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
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
              icon={<SearchX className="size-6" />}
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

  return (
    <>
      <BackLink />
      <section className="mb-6 flex flex-wrap items-end justify-between gap-6 animate-rise">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-title font-bold">{paymentTitle(payment)}</h1>
            <StatusBadge status={payment.status} />
          </div>
          <AmountText paise={payment.amountPaise} size="hero" className="mt-4" />
          <p className="mt-2 text-sm text-fg-muted">{formatDateTime(payment.createdAt)}</p>
        </div>
        {refundable && (
          <Button size="lg" icon={<RotateCcw className="size-4" />} onClick={() => setRefundOpen(true)}>
            Refund
          </Button>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Timeline" subtitle="Every state change, in order" />
          <PaymentTimeline events={timeline} />
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Breakdown" />
            <dl className="divide-y divide-line">
              <Row label="Amount">
                <AmountText paise={payment.amountPaise} size="sm" />
              </Row>
              <Row label="GenzPay fee">
                <AmountText paise={payment.feePaise - payment.feeRefundedPaise} size="sm" sign="minus" />
              </Row>
              <Row label="Refunded">
                <AmountText paise={payment.refundedPaise} size="sm" sign={payment.refundedPaise > 0 ? "minus" : "auto"} />
              </Row>
              <Row label="You keep">
                <AmountText
                  paise={payment.amountPaise - payment.refundedPaise - (payment.feePaise - payment.feeRefundedPaise)}
                  size="md"
                  className="text-success"
                />
              </Row>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Details" />
            <dl className="divide-y divide-line">
              <Row label="Payment ID">
                <span className="font-mono text-xs break-all">{payment.id}</span>
              </Row>
              <Row label="Method">GenzPay wallet</Row>
              {payment.failureMessage && <Row label="Failure">{payment.failureMessage}</Row>}
            </dl>
          </Card>
          {refunds.length > 0 && (
            <Card>
              <CardHeader title="Refunds" subtitle={`${refunds.length} so far`} />
              <ul className="flex flex-col gap-3">
                {refunds.map((refund) => (
                  <li key={refund.id} className="flex items-center justify-between gap-4 rounded-2xl bg-surface-2 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{refund.reason ?? "Refund"}</p>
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
        <RefundSheet
          key={payment.refundablePaise}
          payment={payment}
          open={refundOpen}
          onClose={() => setRefundOpen(false)}
        />
      )}
    </>
  );
}
