"use client";

import { Inbox } from "lucide-react";
import { EmptyState, PagedCard, SegmentedControl } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { useListParams } from "@/lib/use-list-params";
import { PAGE_SIZE } from "./api";
import { PaymentsTable } from "./components/PaymentsTable";
import { usePayments } from "./hooks";
import { STATUS_FILTERS, parseStatusFilter, type StatusFilter } from "./status";

export function PaymentsScreen() {
  const { filter: status, page, navigate } = useListParams<StatusFilter>(parseStatusFilter, "ALL");
  const payments = usePayments(status, page);

  return (
    <>
      <PageHeader
        action={
          <SegmentedControl
            label="Filter by status"
            options={STATUS_FILTERS}
            value={status}
            onChange={(next) => navigate(next, 0)}
          />
        }
      />
      <PagedCard
        label="Payments"
        query={payments}
        pageSize={PAGE_SIZE}
        onPageChange={(next) => navigate(status, next)}
        empty={
          <EmptyState
            icon={<Inbox className="size-5" />}
            title={status === "ALL" ? "No payments yet" : "Nothing with this status"}
            description={
              status === "ALL"
                ? "When customers pay you from their GenzPay wallet, they show up here instantly."
                : "Try another filter to see more payments."
            }
          />
        }
      >
        {(items) => <PaymentsTable payments={items} header />}
      </PagedCard>
    </>
  );
}
