import type { PaymentStatus } from "@/features/payments/types";

export type LiveStatus = "connecting" | "live" | "offline";

export type PaymentChanged = {
  paymentId: string;
  merchantId: string;
  status: PaymentStatus;
  amountPaise: number;
  refundedPaise: number;
  description?: string;
  occurredAt: string;
};
