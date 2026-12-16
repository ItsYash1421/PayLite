import { api } from '../../lib/api-client';

export type Payee = {
  merchantId: string;
  name: string;
  handle: string;
  timesPaid: number;
  lastAmountPaise: number;
  lastPaidAt: string;
};

export function getPayees(): Promise<Payee[]> {
  return api.get('/api/v1/payees?limit=8');
}
