"use client";

import Link from "next/link";
import { AmountText, buttonClass, Card, Skeleton } from "@/components/ui";
import { useBalance } from "../hooks";

export function BalanceHero() {
  const balance = useBalance();
  return (
    <Card role="region" aria-label="Settlement balance" className="flex flex-wrap items-center justify-between gap-4 px-6">
      <div>
        <p className="text-[13px] font-medium text-fg-muted">Settlement balance</p>
        <div className="mt-1 flex min-h-10 items-center">
          {balance.isPending ? (
            <Skeleton className="h-9 w-52" />
          ) : balance.isError ? (
            <p className="text-base font-semibold">Balance unavailable right now</p>
          ) : (
            <AmountText paise={balance.data.balancePaise} size="hero" />
          )}
        </div>
        <p className="mt-1 text-xs text-fg-muted">Net of fees and refunds, straight from the ledger</p>
      </div>
      <Link href="/payments" className={buttonClass({ variant: "secondary" })}>
        View payments
      </Link>
    </Card>
  );
}
