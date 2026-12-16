"use client";

import { ArrowUpRight, Wallet } from "lucide-react";
import { AmountText, Skeleton } from "@/components/ui";
import { useBalance } from "../hooks";

export function BalanceHero() {
  const balance = useBalance();
  return (
    <section className="relative overflow-hidden rounded-card glow p-7 text-white shadow-pop animate-rise sm:p-8">
      <div aria-hidden className="absolute -top-20 -right-16 size-72 rounded-full bg-white/15 blur-3xl" />
      <div className="relative flex items-center gap-2 text-sm font-semibold text-white/80">
        <Wallet className="size-4" />
        Settlement balance
      </div>
      <div className="relative mt-5 min-h-[3.25rem]">
        {balance.isPending ? (
          <Skeleton className="h-13 w-64 bg-white/20 bg-none" />
        ) : balance.isError ? (
          <p className="text-lg font-semibold">Balance unavailable right now</p>
        ) : (
          <AmountText paise={balance.data.balancePaise} size="hero" />
        )}
      </div>
      <p className="relative mt-4 flex items-center gap-1.5 text-sm text-white/75">
        <ArrowUpRight className="size-4" />
        Net of the 2% GenzPay fee, straight from the ledger
      </p>
    </section>
  );
}
