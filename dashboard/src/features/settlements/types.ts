export type PayoutStatus = "PROCESSING" | "PAID";

export type Payout = {
  id: string;
  amountPaise: number;
  status: PayoutStatus;
  accountLast4: string;
  ifsc: string;
  bankName?: string;
  utr?: string;
  createdAt: string;
  paidAt?: string;
};
