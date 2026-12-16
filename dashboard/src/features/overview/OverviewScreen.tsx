"use client";

import { ArrowRight, Inbox } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card, CardHeader, EmptyState, ErrorState, SegmentedControl, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { PaymentListItem } from "@/features/payments/components/PaymentListItem";
import { usePayments } from "@/features/payments/hooks";
import { PageHeader } from "@/features/shell/PageHeader";
import { BalanceHero } from "./components/BalanceHero";
import { StatGrid } from "./components/StatGrid";
import { VolumeChart } from "./components/VolumeChart";
import { useOverview } from "./hooks";
import { RANGE_OPTIONS, type OverviewRange } from "./types";

const RECENT_COUNT = 6;

function greeting(hour: number): string {
  if (hour < 12) {
    return "Good morning";
  }
  return hour < 17 ? "Good afternoon" : "Good evening";
}

export function OverviewScreen() {
  const [range, setRange] = useState<OverviewRange>("14");
  const me = useMe();
  const overview = useOverview(range);
  const recent = usePayments("ALL", 0, RECENT_COUNT);
  const firstName = me.data?.fullName.split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow={firstName ? `${greeting(new Date().getHours())}, ${firstName}` : "Welcome back"}
        title="Overview"
        action={<SegmentedControl label="Date range" options={RANGE_OPTIONS} value={range} onChange={setRange} />}
      />
      <div className="flex flex-col gap-6">
        <BalanceHero />
        {overview.isError ? (
          <Card>
            <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
          </Card>
        ) : (
          <StatGrid overview={overview.data} loading={overview.isPending} />
        )}
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader title="Payment volume" subtitle={`Captured payments, last ${range} days (IST)`} />
            {overview.isPending ? (
              <Skeleton className="h-72" />
            ) : overview.data && overview.data.volumePaise > 0 ? (
              <VolumeChart data={overview.data.daily} />
            ) : (
              <EmptyState
                icon={<Inbox className="size-6" />}
                title="No volume yet"
                description="Payments from GenzPay wallets will chart here as they land."
                className="h-72"
              />
            )}
          </Card>
          <Card>
            <CardHeader
              title="Recent payments"
              action={
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
                >
                  View all
                  <ArrowRight className="size-4" />
                </Link>
              }
            />
            {recent.isPending ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-14" />
                ))}
              </div>
            ) : recent.isError ? (
              <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
            ) : recent.data.items.length === 0 ? (
              <EmptyState
                icon={<Inbox className="size-6" />}
                title="Nothing here yet"
                description="Your first payment will pop up here live."
              />
            ) : (
              <ul className="-mx-3 flex flex-col">
                {recent.data.items.map((payment) => (
                  <li key={payment.id}>
                    <PaymentListItem payment={payment} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
