import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { appConfigKeys } from '../app-config/hooks';
import { paymentKeys } from '../history/hooks';
import { payeeKeys } from '../pay-again/hooks';
import { rewardKeys } from '../rewards/keys';
import { spendKeys } from '../spends/hooks';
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
        queryClient.invalidateQueries({ queryKey: payeeKeys.all }),
        queryClient.invalidateQueries({ queryKey: spendKeys.all }),
        queryClient.invalidateQueries({ queryKey: rewardKeys.all }),
        queryClient.invalidateQueries({ queryKey: appConfigKeys.config }),
      ]),
    [queryClient],
  );
}
