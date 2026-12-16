import type { BusinessType, Kyc, MerchantStatus } from "@/features/business/types";
import type { PayoutStatus } from "@/features/settlements/types";

export type AdminOverview = {
  merchantsByStatus: Record<MerchantStatus, number>;
  oldestUnderReviewAt?: string;
  platformFeesPaise: number;
  gatewayFundsPaise: number;
  payoutsInFlightPaise: number;
  payoutsInFlightCount: number;
};

export type AdminMerchantSummary = {
  id: string;
  name: string;
  status: MerchantStatus;
  ownerName?: string;
  ownerEmail?: string;
  businessType?: BusinessType;
  city?: string;
  kycSubmittedAt?: string;
  createdAt: string;
};

export type KycCheck = {
  label: string;
  passed: boolean;
};

export type MerchantEventType = "SIGNED_UP" | "KYC_SUBMITTED" | "APPROVED" | "REJECTED" | "SUSPENDED" | "REINSTATED";

export type MerchantEvent = {
  type: MerchantEventType;
  actorName?: string;
  note?: string;
  createdAt: string;
};

export type AdminMerchantDetail = {
  id: string;
  name: string;
  status: MerchantStatus;
  statusReason?: string;
  handle?: string;
  paymentAddress?: string;
  ownerName?: string;
  ownerEmail?: string;
  balancePaise: number;
  createdAt: string;
  kycSubmittedAt?: string;
  activatedAt?: string;
  kyc?: Kyc;
  checks: KycCheck[];
  history: MerchantEvent[];
};

export type AdminPayout = {
  id: string;
  merchantId: string;
  merchantName?: string;
  amountPaise: number;
  status: PayoutStatus;
  accountLast4: string;
  utr?: string;
  createdAt: string;
  paidAt?: string;
};

export type ReviewAction = "approve" | "reject" | "suspend" | "reinstate";
