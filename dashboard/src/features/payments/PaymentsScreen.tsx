"use client";

import { Inbox } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Card, EmptyState, ErrorState, Pagination, SegmentedControl, Skeleton } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { cn } from "@/lib/cn";
import { PAGE_SIZE } from "./api";
import { PaymentsTable } from "./components/PaymentsTable";
import { usePayments } from "./hooks";
import { STATUS_FILTERS, parseStatusFilter, type StatusFilter } from "./status";

export function PaymentsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = parseStatusFilter(params.get("status"));
  const page = Math.max(0, Number.parseInt(params.get("page") ?? "0", 10) || 0);
  const payments = usePayments(status, page);

  function navigate(nextStatus: StatusFilter, nextPage: number) {
    const query = new URLSearchParams();
    if (nextStatus !== "ALL") {
      query.set("status", nextStatus);
    }
    if (nextPage > 0) {
      query.set("page", String(nextPage));
    }
    const search = query.toString();
    router.push(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }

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
      <Card padded={false} className="overflow-hidden">
        {payments.isPending ? (
          <div className="flex flex-col gap-2 p-5">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        ) : payments.isError ? (
          <ErrorState error={payments.error} onRetry={() => payments.refetch()} />
        ) : payments.data.items.length === 0 ? (
          <EmptyState
            icon={<Inbox className="size-5" />}
            title={status === "ALL" ? "No payments yet" : "Nothing with this status"}
            description={
              status === "ALL"
                ? "When customers pay you from their GenzPay wallet, they show up here instantly."
                : "Try another filter to see more payments."
            }
          />
        ) : (
          <div className={cn("transition-opacity", payments.isPlaceholderData && "opacity-60")}>
            <PaymentsTable payments={payments.data.items} header />
            <Pagination
              page={payments.data.page}
              pageSize={PAGE_SIZE}
              totalPages={payments.data.totalPages}
              totalItems={payments.data.totalItems}
              onPageChange={(next) => navigate(status, next)}
            />
          </div>
        )}
      </Card>
    </>
  );
}
