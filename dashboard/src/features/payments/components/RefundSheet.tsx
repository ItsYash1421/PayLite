"use client";

import { useState, type FormEvent } from "react";
import { AmountText, Button, Input, Sheet, useToast } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { formatPaise, paiseToRupeeInput, parseRupeesToPaise } from "@/lib/format";
import { useRefund } from "../hooks";
import type { Payment } from "../types";

type RefundSheetProps = {
  payment: Payment;
  open: boolean;
  onClose: () => void;
};

const MAX_REASON = 255;

export function RefundSheet({ payment, open, onClose }: RefundSheetProps) {
  const [amount, setAmount] = useState(() => paiseToRupeeInput(payment.refundablePaise));
  const [reason, setReason] = useState("");
  const refund = useRefund(payment.id);
  const toast = useToast();

  const paise = parseRupeesToPaise(amount);
  const tooMuch = paise !== null && paise > payment.refundablePaise;
  const amountError =
    amount.trim() === "" ? undefined : paise === null ? "Enter an amount like 250 or 99.50" : tooMuch
      ? `You can refund up to ${formatPaise(payment.refundablePaise)}`
      : undefined;

  function close() {
    refund.reset();
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (paise === null || tooMuch) {
      return;
    }
    refund.mutate(
      { amountPaise: paise, reason: reason.trim() || undefined },
      {
        onSuccess: (created) => {
          toast.show({ tone: "success", title: `${created.amountDisplay} refunded`, description: "Back in the customer's wallet" });
          close();
        },
      },
    );
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Refund payment"
      description={
        <>
          Up to <AmountText paise={payment.refundablePaise} className="text-[13px] font-semibold text-fg" /> can still go
          back to the customer.
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="refund-form" loading={refund.isPending} disabled={!paise || tooMuch}>
            Refund {paise && !tooMuch ? formatPaise(paise) : ""}
          </Button>
        </>
      }
    >
      <form id="refund-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label="Amount"
          prefix="₹"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError}
          autoFocus
        />
        <div className="-mt-1 flex gap-2">
          {[0.25, 0.5, 1].map((share) => {
            const sharePaise = Math.floor(payment.refundablePaise * share);
            return (
              <Button
                key={share}
                variant="secondary"
                size="sm"
                disabled={sharePaise === 0}
                onClick={() => setAmount(paiseToRupeeInput(sharePaise))}
              >
                {share === 1 ? "Full" : `${share * 100}%`}
              </Button>
            );
          })}
        </div>
        <Input
          label="Reason (optional)"
          value={reason}
          maxLength={MAX_REASON}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Order cancelled"
        />
        <p className="rounded-control bg-surface-2 px-3.5 py-2.5 text-xs text-fg-muted">
          The matching share of the GenzPay fee comes back to you. A refund can&apos;t be undone.
        </p>
        <FormError error={refund.error} />
      </form>
    </Sheet>
  );
}
