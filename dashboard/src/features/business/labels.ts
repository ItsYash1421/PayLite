import type { BadgeTone } from "@/components/ui";
import type { BusinessCategory, BusinessType, MerchantStatus } from "./types";

export const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "PROPRIETORSHIP", label: "Proprietorship" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "LLP", label: "LLP" },
  { value: "PRIVATE_LIMITED", label: "Private limited" },
  { value: "PUBLIC_LIMITED", label: "Public limited" },
];

export const CATEGORIES: { value: BusinessCategory; label: string }[] = [
  { value: "FOOD_AND_BEVERAGES", label: "Food and beverages" },
  { value: "RETAIL", label: "Retail" },
  { value: "SERVICES", label: "Services" },
  { value: "EDUCATION", label: "Education" },
  { value: "HEALTHCARE", label: "Healthcare" },
  { value: "TRAVEL", label: "Travel" },
  { value: "OTHER", label: "Other" },
];

export const MERCHANT_STATUS: Record<MerchantStatus, { label: string; tone: BadgeTone }> = {
  PENDING_KYC: { label: "KYC pending", tone: "warning" },
  UNDER_REVIEW: { label: "Under review", tone: "accent" },
  ACTIVE: { label: "Active", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  SUSPENDED: { label: "Suspended", tone: "neutral" },
};

export function labelOf<T extends string>(options: { value: T; label: string }[], value: T | undefined): string | undefined {
  return options.find((option) => option.value === value)?.label;
}

export function maskedAccount(last4: string): string {
  return `•••• ${last4}`;
}
