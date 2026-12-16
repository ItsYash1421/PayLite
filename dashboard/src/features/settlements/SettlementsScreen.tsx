"use client";

import { Landmark } from "lucide-react";
import { useState } from "react";
import { AmountText, Button, Card, CardHeader, EmptyState, Notice, Pagination, QueryView, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { isMerchantAdmin } from "@/features/auth/types";
import { useMerchantProfile } from "@/features/business/hooks";
import { maskedAccount } from "@/features/business/labels";
import { useBalance } from "@/features/overview/hooks";
import { cn } from "@/lib/cn";
import { isEmptyPage } from "@/lib/page";
import { PAYOUT_PAGE_SIZE } from "./api";
import { PayoutsTable } from "./components/PayoutsTable";
import { WithdrawSheet } from "./components/WithdrawSheet";
import { usePayouts } from "./hooks";

function BalanceCard() {
  const [withdrawing, setWithdrawing] = useState(false);
  const balance = useBalance();
  const profile = useMerchantProfile();
  const me = useMe();
  const bank = profile.data?.kyc;
  const active = profile.data?.status === "ACTIVE";
  const available = balance.data?.balancePaise ?? 0;
  const canWithdraw = isMerchantAdmin(me.data) && active && Boolean(bank) && available >= 100;

  return (
    <Card role="region" aria-label="Available balance" className="flex flex-wrap items-center justify-between gap-4 px-6">
      <div>
        <p className="text-[13px] font-medium text-fg-muted">Available to withdraw</p>
        <div className="mt-1 flex min-h-10 items-center">
          {balance.isPending ? (
            <Skeleton className="h-9 w-52" />
          ) : balance.isError ? (
            <p className="text-base font-semibold">Balance unavailable right now</p>
          ) : (
            <AmountText paise={available} size="hero" />
          )}
        </div>
        <p className="mt-1 text-xs text-fg-muted">
          {bank
            ? `To ${bank.bankName ?? bank.ifsc} ${maskedAccount(bank.accountLast4)} · usually arrives in a few minutes`
            : "Add bank details during KYC to withdraw"}
        </p>
      </div>
      {isMerchantAdmin(me.data) && (
        <Button onClick={() => setWithdrawing(true)} disabled={!canWithdraw}>
          Withdraw to bank
        </Button>
      )}
      {withdrawing && bank && (
        <WithdrawSheet open onClose={() => setWithdrawing(false)} availablePaise={available} bank={bank} />
      )}
    </Card>
  );
}

export function SettlementsScreen() {
  const [page, setPage] = useState(0);
  const payouts = usePayouts(page);
  const profile = useMerchantProfile();
  const inactive = profile.data && profile.data.status !== "ACTIVE";

  return (
    <div className="flex flex-col gap-5">
      {inactive && (
        <Notice tone="warning" title="Withdrawals open once your business is active">
          You can still see past payouts here.
        </Notice>
      )}
      <BalanceCard />
      <Card padded={false} className="overflow-hidden" role="region" aria-label="Payouts">
        <CardHeader title="Payouts" className="mb-0 border-b border-line px-5 py-4" />
        <QueryView
          query={payouts}
          isEmpty={isEmptyPage}
          empty={
            <EmptyState
              icon={<Landmark className="size-5" />}
              title="No payouts yet"
              description="Withdraw your balance and each transfer to your bank shows up here with its bank reference."
            />
          }
        >
          {(data) => (
            <div className={cn("transition-opacity", payouts.isPlaceholderData && "opacity-60")}>
              <PayoutsTable payouts={data.items} />
              <Pagination
                page={data.page}
                pageSize={PAYOUT_PAGE_SIZE}
                totalPages={data.totalPages}
                totalItems={data.totalItems}
                onPageChange={setPage}
              />
            </div>
          )}
        </QueryView>
      </Card>
    </div>
  );
}
