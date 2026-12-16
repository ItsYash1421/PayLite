"use client";

import { Clock, Hourglass } from "lucide-react";
import type { ReactNode } from "react";
import { Card, EmptyState, ErrorState, Notice, Skeleton } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { isMerchantAdmin } from "@/features/auth/types";
import { formatDateTime } from "@/lib/format";
import { useMerchantProfile } from "../hooks";
import type { MerchantProfile } from "../types";
import { BusinessStatusBadge } from "./BusinessStatusBadge";
import { KycForm } from "./KycForm";
import { KycSummary } from "./KycSummary";

function UnderReview({ profile }: { profile: MerchantProfile }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="flex flex-col items-center px-8 py-12 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <Clock className="size-5.5" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">Your application is under review</h2>
        <p className="mt-2 max-w-md text-sm text-fg-muted">
          {profile.kycSubmittedAt && <>Submitted {formatDateTime(profile.kycSubmittedAt)}. </>}
          We&apos;ll switch on payments as soon as it&apos;s approved, usually within a working day.
        </p>
        <div className="mt-4">
          <BusinessStatusBadge status={profile.status} />
        </div>
      </Card>
      {profile.kyc && (
        <Card className="px-6">
          <h2 className="mb-1 text-[15px] font-semibold">What you sent</h2>
          <KycSummary kyc={profile.kyc} />
        </Card>
      )}
    </div>
  );
}

function Onboarding({ profile, canEdit }: { profile: MerchantProfile; canEdit: boolean }) {
  const rejected = profile.status === "REJECTED";
  return (
    <div className="flex flex-col gap-5">
      {rejected ? (
        <Notice tone="danger" title="We couldn't approve your application">
          {profile.statusReason} Fix the details below and send it again.
        </Notice>
      ) : (
        <Notice tone="warning" title="Complete KYC to start accepting payments">
          It takes about 2 minutes. Our team usually reviews within a working day.
        </Notice>
      )}
      {canEdit ? (
        <KycForm businessName={profile.name} kyc={profile.kyc} />
      ) : (
        <Card>
          <EmptyState
            icon={<Hourglass className="size-5" />}
            title="Waiting for your admin"
            description="The account admin needs to finish KYC before payments can start."
          />
        </Card>
      )}
    </div>
  );
}

export function ActivationGate({ children }: { children: ReactNode }) {
  const profile = useMerchantProfile();
  const me = useMe();

  if (profile.isPending) {
    return <Skeleton className="h-64" />;
  }
  if (profile.isError) {
    return (
      <Card>
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
      </Card>
    );
  }
  const { status, statusReason } = profile.data;
  if (status === "PENDING_KYC" || status === "REJECTED") {
    return <Onboarding profile={profile.data} canEdit={isMerchantAdmin(me.data)} />;
  }
  if (status === "UNDER_REVIEW") {
    return <UnderReview profile={profile.data} />;
  }
  return (
    <>
      {status === "SUSPENDED" && (
        <Notice tone="danger" title="Payments are paused on this account" className="mb-5">
          {statusReason} Contact GenzPay support to get it reviewed.
        </Notice>
      )}
      {children}
    </>
  );
}
