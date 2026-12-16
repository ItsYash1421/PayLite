import { api } from '../../lib/api-client';
import { PaymentResponse } from '../history/types';

export type Checkout = {
  provider: string;
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
};

export type TopUp = { payment: PaymentResponse; checkout: Checkout };

export type GatewayProof = {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

export function createTopUp(amountPaise: number, idempotencyKey: string): Promise<TopUp> {
  return api.post('/api/v1/wallet/top-ups', { amountPaise }, { idempotencyKey });
}

export function confirmTopUp(paymentId: string, proof: GatewayProof): Promise<PaymentResponse> {
  return api.post(`/api/v1/wallet/top-ups/${encodeURIComponent(paymentId)}/confirm`, proof, {
    idempotencyKey: `confirm-${proof.razorpayPaymentId}`,
  });
}
