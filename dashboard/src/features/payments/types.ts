export type PaymentStatus =
  | "CREATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export type Payment = {
  id: string;
  kind: "WALLET_TOP_UP" | "MERCHANT_PAYMENT";
  status: PaymentStatus;
  amountPaise: number;
  amountDisplay: string;
  feePaise: number;
  feeRefundedPaise: number;
  refundedPaise: number;
  refundablePaise: number;
  currency: string;
  merchantId?: string;
  description?: string;
  gateway?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  failureCode?: string;
  failureMessage?: string;
  createdAt: string;
  updatedAt: string;
};

export type PaymentEvent = {
  sequence: number;
  type: "CREATED" | "STATUS_CHANGED" | "NOTE";
  fromStatus?: PaymentStatus;
  toStatus?: PaymentStatus;
  amountPaise?: number;
  detail?: string;
  createdAt: string;
};

export type Refund = {
  id: string;
  paymentId: string;
  amountPaise: number;
  amountDisplay: string;
  feeReversedPaise: number;
  reason?: string;
  createdAt: string;
};

export type PaymentDetail = {
  payment: Payment;
  timeline: PaymentEvent[];
  refunds: Refund[];
};

export type Page<T> = {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

export type RefundInput = {
  amountPaise: number;
  reason?: string;
};
