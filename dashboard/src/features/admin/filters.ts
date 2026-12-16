import type { MerchantStatus } from "@/features/business/types";
import type { PayoutStatus } from "@/features/settlements/types";
import { filterParser } from "@/lib/use-list-params";
import type { MerchantEventType } from "./types";

export type MerchantFilter = MerchantStatus | "ALL";
export type PayoutFilter = PayoutStatus | "ALL";

export const MERCHANT_FILTERS: { value: MerchantFilter; label: string }[] = [
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "ACTIVE", label: "Active" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "PENDING_KYC", label: "KYC pending" },
  { value: "ALL", label: "All" },
];

export const PAYOUT_FILTERS: { value: PayoutFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PAID", label: "Paid" },
];

export const parseMerchantFilter = filterParser<MerchantFilter>(MERCHANT_FILTERS, "UNDER_REVIEW");
export const parsePayoutFilter = filterParser<PayoutFilter>(PAYOUT_FILTERS, "ALL");

export const EVENT_LABELS: Record<MerchantEventType, string> = {
  SIGNED_UP: "Signed up",
  KYC_SUBMITTED: "KYC submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SUSPENDED: "Suspended",
  REINSTATED: "Reinstated",
};
