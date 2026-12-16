"use client";

import { useState } from "react";
import { Button, Card, CardHeader, useToast } from "@/components/ui";
import { useReview } from "../hooks";
import type { AdminMerchantDetail, ReviewAction } from "../types";
import { ReasonSheet } from "./ReasonSheet";

type ReasonAction = Extract<ReviewAction, "reject" | "suspend">;

const REASON_COPY: Record<ReasonAction, { title: string; description: string; confirm: string; placeholder: string }> = {
  reject: {
    title: "Reject application",
    description: "The merchant sees this reason and can fix their details and submit again.",
    confirm: "Reject",
    placeholder: "e.g. PAN does not match the business name",
  },
  suspend: {
    title: "Suspend merchant",
    description: "Payments and payouts stop right away. The merchant sees this reason.",
    confirm: "Suspend",
    placeholder: "e.g. Unusual refund pattern under investigation",
  },
};

const DONE_MESSAGES: Record<ReviewAction, string> = {
  approve: "Merchant approved",
  reject: "Application rejected",
  suspend: "Merchant suspended",
  reinstate: "Merchant reinstated",
};

function statusCopy(merchant: AdminMerchantDetail): string {
  switch (merchant.status) {
    case "UNDER_REVIEW":
      return "Check the documents and the automatic checks, then decide.";
    case "ACTIVE":
      return "Accepting payments. Suspend it to stop payments and payouts.";
    case "SUSPENDED":
      return "Payments and payouts are paused.";
    case "REJECTED":
      return "Waiting for the merchant to fix their details and submit again.";
    case "PENDING_KYC":
      return "Waiting for the merchant to submit KYC.";
  }
}

export function DecisionCard({ merchant }: { merchant: AdminMerchantDetail }) {
  const [asking, setAsking] = useState<ReasonAction | null>(null);
  const review = useReview(merchant.id);
  const toast = useToast();

  function run(action: ReviewAction, reason?: string) {
    review.mutate(
      { action, reason },
      {
        onSuccess: (detail) => {
          setAsking(null);
          toast.show({
            tone: "success",
            title: DONE_MESSAGES[action],
            description: action === "approve" ? detail.paymentAddress : detail.name,
          });
        },
      },
    );
  }

  const copy = asking ? REASON_COPY[asking] : null;

  return (
    <Card className="px-6">
      <CardHeader title="Decision" subtitle={statusCopy(merchant)} className="mb-0" />
      {merchant.status === "UNDER_REVIEW" && (
        <div className="mt-4 flex gap-2">
          <Button block loading={review.isPending && !asking} onClick={() => run("approve")}>
            Approve
          </Button>
          <Button block variant="secondary" onClick={() => setAsking("reject")}>
            Reject
          </Button>
        </div>
      )}
      {merchant.status === "ACTIVE" && (
        <Button block variant="secondary" className="mt-4" onClick={() => setAsking("suspend")}>
          Suspend merchant
        </Button>
      )}
      {merchant.status === "SUSPENDED" && (
        <Button block className="mt-4" loading={review.isPending} onClick={() => run("reinstate")}>
          Reinstate merchant
        </Button>
      )}
      {asking && copy && (
        <ReasonSheet
          open
          title={copy.title}
          description={copy.description}
          confirmLabel={copy.confirm}
          placeholder={copy.placeholder}
          pending={review.isPending}
          error={review.error}
          onConfirm={(reason) => run(asking, reason)}
          onClose={() => {
            review.reset();
            setAsking(null);
          }}
        />
      )}
    </Card>
  );
}
