import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { paymentKeys } from '../history/hooks';
import { getWallet } from './api';

export const walletKeys = { wallet: ['wallet'] as const };

export function useWallet() {
  return useQuery({ queryKey: walletKeys.wallet, queryFn: getWallet });
}

export function useRefreshMoney() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: walletKeys.wallet }),
        queryClient.invalidateQueries({ queryKey: paymentKeys.all }),
      ]),
    [queryClient],
  );
}
