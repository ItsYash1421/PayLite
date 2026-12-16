import type { BadgeTone } from "@/components/ui";
import type { PayoutStatus } from "./types";

export const PAYOUT_STATUS: Record<PayoutStatus, { label: string; tone: BadgeTone }> = {
  PROCESSING: { label: "Processing", tone: "accent" },
  PAID: { label: "Paid", tone: "success" },
};
