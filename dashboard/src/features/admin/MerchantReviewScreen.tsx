"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { AmountText, Card, CardHeader, DetailList, ErrorState, Notice, Skeleton } from "@/components/ui";
import { BusinessStatusBadge } from "@/features/business/components/BusinessStatusBadge";
import { businessDetails, documentDetails } from "@/features/business/components/KycSummary";
import { formatDateTime } from "@/lib/format";
import { CheckList } from "./components/CheckList";
import { DecisionCard } from "./components/DecisionCard";
import { HistoryList } from "./components/HistoryList";
import { useAdminMerchant } from "./hooks";
import type { AdminMerchantDetail } from "./types";

function ReasonNotice({ merchant }: { merchant: AdminMerchantDetail }) {
  if (!merchant.statusReason || (merchant.status !== "REJECTED" && merchant.status !== "SUSPENDED")) {
    return null;
  }
  return (
    <Notice tone="danger" title={merchant.status === "REJECTED" ? "Rejected" : "Suspended"} className="mb-5">
      {merchant.statusReason}
    </Notice>
  );
}

function ReviewBody({ merchant }: { merchant: AdminMerchantDetail }) {
  const failed = merchant.checks.filter((check) => !check.passed).length;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{merchant.name}</h2>
        <BusinessStatusBadge status={merchant.status} />
      </div>
      <ReasonNotice merchant={merchant} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          {merchant.kyc ? (
            <>
              <Card className="px-6">
                <CardHeader title="Business" className="mb-1" />
                <DetailList items={businessDetails(merchant.kyc)} />
              </Card>
              <Card className="px-6">
                <CardHeader title="Documents and bank" className="mb-1" />
                <DetailList items={documentDetails(merchant.kyc)} />
              </Card>
              <Card className="px-6">
                <CardHeader
                  title="Automatic checks"
                  subtitle={failed === 0 ? "Everything lines up" : `${failed} of ${merchant.checks.length} need a closer look`}
                />
                <CheckList checks={merchant.checks} />
              </Card>
            </>
          ) : (
            <Card>
              <p className="py-6 text-center text-sm text-fg-muted">This merchant hasn&apos;t submitted KYC yet.</p>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-5">
          <DecisionCard merchant={merchant} />
          <Card className="px-6">
            <CardHeader title="Account" className="mb-1" />
            <DetailList
              items={[
                ["Owner", merchant.ownerName],
                ["Email", merchant.ownerEmail],
                ["Payment address", merchant.paymentAddress],
                ["Balance", <AmountText key="balance" paise={merchant.balancePaise} size="sm" />],
                ["Signed up", formatDateTime(merchant.createdAt)],
                ["Activated", merchant.activatedAt && formatDateTime(merchant.activatedAt)],
              ]}
            />
          </Card>
          <Card className="px-6">
            <CardHeader title="History" />
            <HistoryList events={merchant.history} />
          </Card>
        </div>
      </div>
    </>
  );
}

export function MerchantReviewScreen({ id }: { id: string }) {
  const merchant = useAdminMerchant(id);
  return (
    <>
      <Link
        href="/admin/merchants"
        className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-fg-muted hover:text-fg"
      >
        <ChevronLeft className="size-4" />
        Merchants
      </Link>
      {merchant.isPending ? (
        <Skeleton className="h-96" />
      ) : merchant.isError ? (
        <Card>
          <ErrorState error={merchant.error} onRetry={() => merchant.refetch()} />
        </Card>
      ) : (
        <ReviewBody merchant={merchant.data} />
      )}
    </>
  );
}
