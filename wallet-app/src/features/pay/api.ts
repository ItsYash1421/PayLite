import { api } from '../../lib/api-client';
import { PaymentResponse } from '../history/types';

export type Merchant = { id: string; name: string; handle: string; paymentAddress: string };

export type PayInput = { merchantId: string; amountPaise: number; description?: string; pin: string };

export function findMerchant(address: string): Promise<Merchant> {
  return api.get(`/api/v1/merchants/${encodeURIComponent(address)}`);
}

export function pay(input: PayInput, idempotencyKey: string): Promise<PaymentResponse> {
  return api.post('/api/v1/payments', input, { idempotencyKey });
}
