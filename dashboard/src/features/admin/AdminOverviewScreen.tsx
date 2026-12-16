"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { AmountText, Card, CardHeader, EmptyState, Notice, QueryView, StatStrip, StatTile } from "@/components/ui";
import { formatCount, formatRelative, plural } from "@/lib/format";
import { isEmptyPage } from "@/lib/page";
import { MerchantsTable } from "./components/MerchantsTable";
import { useAdminMerchants, useAdminOverview } from "./hooks";

const QUEUE_PREVIEW = 5;

function OverviewStats() {
  const overview = useAdminOverview();
  const data = overview.data;
  const loading = overview.isPending;
  if (overview.isError) {
    return (
      <Notice tone="danger" title="Platform totals are unavailable right now">
        The review queue below still works.
      </Notice>
    );
  }
  const waiting = data?.merchantsByStatus.UNDER_REVIEW ?? 0;
  return (
    <StatStrip>
      <StatTile
        label="Awaiting review"
        loading={loading}
        value={formatCount(waiting)}
        hint={data?.oldestUnderReviewAt ? `Oldest sent ${formatRelative(data.oldestUnderReviewAt)}` : "Queue is clear"}
      />
      <StatTile
        label="Active merchants"
        loading={loading}
        value={formatCount(data?.merchantsByStatus.ACTIVE ?? 0)}
        hint={`${formatCount(data?.merchantsByStatus.SUSPENDED ?? 0)} suspended`}
      />
      <StatTile
        label="Platform fees"
        loading={loading}
        value={<AmountText paise={data?.platformFeesPaise ?? 0} size="lg" />}
        hint="Earned on captured payments"
      />
      <StatTile
        label="Payouts in flight"
        loading={loading}
        value={<AmountText paise={data?.payoutsInFlightPaise ?? 0} size="lg" />}
        hint={`${plural(data?.payoutsInFlightCount ?? 0, "payout")} processing`}
      />
    </StatStrip>
  );
}

function ReviewQueue() {
  const queue = useAdminMerchants("UNDER_REVIEW", 0, QUEUE_PREVIEW);
  return (
    <Card padded={false} role="region" aria-label="Review queue" className="overflow-hidden">
      <CardHeader
        title="Review queue"
        subtitle="Oldest applications first"
        className="mb-0 border-b border-line px-5 py-4"
        action={
          <Link href="/admin/merchants" className="text-[13px] font-medium text-accent-strong hover:underline">
            View all
          </Link>
        }
      />
      <QueryView
        query={queue}
        isEmpty={isEmptyPage}
        empty={
          <EmptyState
            icon={<CircleCheck className="size-5" />}
            title="You're all caught up"
            description="New applications show up here as soon as a merchant submits KYC."
          />
        }
      >
        {(data) => <MerchantsTable merchants={data.items} />}
      </QueryView>
    </Card>
  );
}

export function AdminOverviewScreen() {
  return (
    <div className="flex flex-col gap-5">
      <OverviewStats />
      <ReviewQueue />
    </div>
  );
}
