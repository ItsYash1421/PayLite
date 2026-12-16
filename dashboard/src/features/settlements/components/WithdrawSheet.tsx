"use client";

import { useState, type FormEvent } from "react";
import { AmountText, Button, Input, Sheet, useToast } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { maskedAccount } from "@/features/business/labels";
import type { Kyc } from "@/features/business/types";
import { formatPaise, paiseToRupeeInput, parseRupeesToPaise } from "@/lib/format";
import { useWithdraw } from "../hooks";

const MIN_PAISE = 100;

function amountError(input: string, paise: number | null, availablePaise: number): string | undefined {
  if (input.trim() === "") {
    return undefined;
  }
  if (paise === null) {
    return "Enter an amount like 500 or 1250.50";
  }
  if (paise > availablePaise) {
    return `You can withdraw up to ${formatPaise(availablePaise)}`;
  }
  return paise < MIN_PAISE ? "The smallest payout is ₹1" : undefined;
}

type WithdrawSheetProps = {
  open: boolean;
  onClose: () => void;
  availablePaise: number;
  bank: Kyc;
};

export function WithdrawSheet({ open, onClose, availablePaise, bank }: WithdrawSheetProps) {
  const [amount, setAmount] = useState(() => paiseToRupeeInput(availablePaise));
  const withdraw = useWithdraw();
  const toast = useToast();
  const paise = parseRupeesToPaise(amount);
  const error = amountError(amount, paise, availablePaise);
  const valid = paise !== null && !error;
  const bankLabel = `${bank.bankName ?? bank.ifsc} ${maskedAccount(bank.accountLast4)}`;

  function close() {
    withdraw.reset();
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || paise === null) {
      return;
    }
    withdraw.mutate(paise, {
      onSuccess: (payout) => {
        toast.show({ tone: "success", title: `${formatPaise(payout.amountPaise)} on its way`, description: `To ${bankLabel}` });
        close();
      },
    });
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Withdraw to bank"
      description={
        <>
          <AmountText paise={availablePaise} className="text-[13px] font-semibold text-fg" /> available · to {bankLabel}
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="withdraw-form" loading={withdraw.isPending} disabled={!valid}>
            Withdraw {valid && paise ? formatPaise(paise) : ""}
          </Button>
        </>
      }
    >
      <form id="withdraw-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label="Amount"
          prefix="₹"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={error}
          autoFocus
        />
        <p className="rounded-control bg-surface-2 px-3.5 py-2.5 text-xs text-fg-muted">
          Payouts usually reach your bank in a few minutes. The money leaves your GenzPay balance right away.
        </p>
        <FormError error={withdraw.error} />
      </form>
    </Sheet>
  );
}
