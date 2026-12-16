export type MerchantStatus = "PENDING_KYC" | "UNDER_REVIEW" | "ACTIVE" | "REJECTED" | "SUSPENDED";

export type BusinessType = "PROPRIETORSHIP" | "PARTNERSHIP" | "LLP" | "PRIVATE_LIMITED" | "PUBLIC_LIMITED";

export type BusinessCategory =
  | "FOOD_AND_BEVERAGES"
  | "RETAIL"
  | "SERVICES"
  | "EDUCATION"
  | "HEALTHCARE"
  | "TRAVEL"
  | "OTHER";

export type Kyc = {
  legalName: string;
  businessType: BusinessType;
  category: BusinessCategory;
  city: string;
  pan: string;
  gstin?: string;
  accountHolder: string;
  accountLast4: string;
  ifsc: string;
  bankName?: string;
  updatedAt: string;
};

export type MerchantProfile = {
  id: string;
  name: string;
  status: MerchantStatus;
  statusReason?: string;
  handle?: string;
  paymentAddress?: string;
  qrPayload?: string;
  kycSubmittedAt?: string;
  activatedAt?: string;
  createdAt: string;
  kyc?: Kyc;
};

export type KycInput = {
  legalName: string;
  businessType: BusinessType;
  category: BusinessCategory;
  city: string;
  pan: string;
  gstin?: string;
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
};
