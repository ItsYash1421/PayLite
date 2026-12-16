"use client";

import { Landmark } from "lucide-react";
import { EmptyState, PagedCard, SegmentedControl } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { useListParams } from "@/lib/use-list-params";
import { ADMIN_PAGE_SIZE } from "./api";
import { AdminPayoutsTable } from "./components/AdminPayoutsTable";
import { PAYOUT_FILTERS, parsePayoutFilter, type PayoutFilter } from "./filters";
import { useAdminPayouts } from "./hooks";

export function PayoutsScreen() {
  const { filter: status, page, navigate } = useListParams<PayoutFilter>(parsePayoutFilter, "ALL");
  const payouts = useAdminPayouts(status, page);

  return (
    <>
      <PageHeader
        description="Every merchant withdrawal across the platform."
        action={
          <SegmentedControl
            label="Filter by status"
            options={PAYOUT_FILTERS}
            value={status}
            onChange={(next) => navigate(next, 0)}
          />
        }
      />
      <PagedCard
        label="Payouts"
        query={payouts}
        pageSize={ADMIN_PAGE_SIZE}
        onPageChange={(next) => navigate(status, next)}
        empty={
          <EmptyState
            icon={<Landmark className="size-5" />}
            title="No payouts here"
            description="Merchant withdrawals to their banks show up here."
          />
        }
      >
        {(items) => <AdminPayoutsTable payouts={items} />}
      </PagedCard>
    </>
  );
}
