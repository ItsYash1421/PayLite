export type PaymentStatus = 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
export type PaymentKind = 'WALLET_TOP_UP' | 'MERCHANT_PAYMENT';

export type PaymentResponse = {
  id: string;
  kind: PaymentKind;
  status: PaymentStatus;
  amountPaise: number;
  amountDisplay: string;
  refundedPaise: number;
  currency: string;
  merchantId?: string;
  merchantName?: string;
  description?: string;
  gateway?: string;
  failureCode?: string;
  failureMessage?: string;
  createdAt: string;
  updatedAt: string;
  rewardCardId?: string;
};

export type PaymentEvent = {
  sequence: number;
  type: 'CREATED' | 'STATUS_CHANGED' | 'NOTE';
  fromStatus?: PaymentStatus;
  toStatus?: PaymentStatus;
  amountPaise?: number;
  detail?: string;
  createdAt: string;
};

export type Refund = {
  id: string;
  amountPaise: number;
  reason?: string;
  createdAt: string;
};

export type PaymentDetail = {
  payment: PaymentResponse;
  timeline: PaymentEvent[];
  refunds: Refund[];
};
