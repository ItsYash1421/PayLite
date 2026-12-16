import { api } from '../../lib/api-client';
import { Page } from '../../lib/types';
import { PaymentDetail, PaymentResponse } from './types';

export const HISTORY_PAGE_SIZE = 20;
export const RECENT_COUNT = 5;

export function listPayments(page: number, size: number): Promise<Page<PaymentResponse>> {
  return api.get(`/api/v1/payments?page=${page}&size=${size}`);
}

export function getPayment(paymentId: string): Promise<PaymentDetail> {
  return api.get(`/api/v1/payments/${encodeURIComponent(paymentId)}`);
}
