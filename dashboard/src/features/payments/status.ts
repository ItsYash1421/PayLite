import type { BadgeTone } from "@/components/ui";
import type { PaymentStatus } from "./types";

type StatusMeta = {
  label: string;
  tone: BadgeTone;
};

export const STATUS_META: Record<PaymentStatus, StatusMeta> = {
  CREATED: { label: "Created", tone: "neutral" },
  PENDING: { label: "Pending", tone: "accent" },
  SUCCEEDED: { label: "Succeeded", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  PARTIALLY_REFUNDED: { label: "Partly refunded", tone: "warning" },
  REFUNDED: { label: "Refunded", tone: "info" },
};

export type StatusFilter = "ALL" | PaymentStatus;

export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "SUCCEEDED", label: "Succeeded" },
  { value: "PARTIALLY_REFUNDED", label: "Partly refunded" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "FAILED", label: "Failed" },
];

export function parseStatusFilter(value: string | null): StatusFilter {
  return STATUS_FILTERS.some((filter) => filter.value === value) ? (value as StatusFilter) : "ALL";
}
