"use client";

import { Store } from "lucide-react";
import { EmptyState, PagedCard, SegmentedControl } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { useListParams } from "@/lib/use-list-params";
import { ADMIN_PAGE_SIZE } from "./api";
import { MerchantsTable } from "./components/MerchantsTable";
import { MERCHANT_FILTERS, parseMerchantFilter, type MerchantFilter } from "./filters";
import { useAdminMerchants } from "./hooks";

export function MerchantsScreen() {
  const { filter: status, page, navigate } = useListParams<MerchantFilter>(parseMerchantFilter, "UNDER_REVIEW");
  const merchants = useAdminMerchants(status, page);

  return (
    <>
      <PageHeader
        action={
          <SegmentedControl
            label="Filter by status"
            options={MERCHANT_FILTERS}
            value={status}
            onChange={(next) => navigate(next, 0)}
          />
        }
      />
      <PagedCard
        label="Merchants"
        query={merchants}
        pageSize={ADMIN_PAGE_SIZE}
        onPageChange={(next) => navigate(status, next)}
        empty={
          <EmptyState
            icon={<Store className="size-5" />}
            title={status === "UNDER_REVIEW" ? "Review queue is clear" : "No merchants here"}
            description={
              status === "UNDER_REVIEW"
                ? "New applications show up here as soon as a merchant submits KYC."
                : "Try another filter to see more merchants."
            }
          />
        }
      >
        {(items) => <MerchantsTable merchants={items} />}
      </PagedCard>
    </>
  );
}
