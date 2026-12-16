"use client";

import { Inbox } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card, CardHeader, EmptyState, ErrorState, SegmentedControl, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { PaymentsTable } from "@/features/payments/components/PaymentsTable";
import { usePayments } from "@/features/payments/hooks";
import { PageHeader } from "@/features/shell/PageHeader";
import { BalanceHero } from "./components/BalanceHero";
import { StatGrid } from "./components/StatGrid";
import { VolumeChart } from "./components/VolumeChart";
import { useOverview } from "./hooks";
import { RANGE_OPTIONS, type OverviewRange } from "./types";

const RECENT_COUNT = 5;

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
        description={firstName ? `${greeting(new Date().getHours())}, ${firstName}` : "Welcome back"}
        action={<SegmentedControl label="Date range" options={RANGE_OPTIONS} value={range} onChange={setRange} />}
      />
      <div className="flex flex-col gap-5">
        <BalanceHero />
        {overview.isError ? (
          <Card>
            <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
          </Card>
        ) : (
          <StatGrid overview={overview.data} loading={overview.isPending} />
        )}
        <Card className="px-6">
          <CardHeader title="Collections" subtitle={`Captured payments per day, last ${range} days (IST)`} />
          {overview.isPending ? (
            <Skeleton className="h-64" />
          ) : overview.data && overview.data.volumePaise > 0 ? (
            <VolumeChart data={overview.data.daily} />
          ) : (
            <EmptyState
              icon={<Inbox className="size-5" />}
              title="No collections yet"
              description="Payments from GenzPay wallets will chart here as they land."
              className="h-64"
            />
          )}
        </Card>
        <Card role="region" aria-label="Recent payments" padded={false} className="overflow-hidden">
          <CardHeader
            title="Recent payments"
            className="mb-0 border-b border-line px-5 py-4"
            action={
              <Link href="/payments" className="text-[13px] font-semibold text-accent-strong hover:underline">
                View all
              </Link>
            }
          />
          {recent.isPending ? (
            <div className="flex flex-col gap-2 p-5">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-10" />
              ))}
            </div>
          ) : recent.isError ? (
            <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
          ) : recent.data.items.length === 0 ? (
            <EmptyState
              icon={<Inbox className="size-5" />}
              title="Nothing here yet"
              description="Your first payment will show up here live."
            />
          ) : (
            <PaymentsTable payments={recent.data.items} />
          )}
        </Card>
      </div>
    </>
  );
}
