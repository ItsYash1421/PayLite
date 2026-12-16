import { api } from '../../lib/api-client';

export type Wallet = {
  accountId: string;
  balancePaise: number;
  balanceDisplay: string;
  currency: string;
};

export function getWallet(): Promise<Wallet> {
  return api.get('/api/v1/wallet');
}
