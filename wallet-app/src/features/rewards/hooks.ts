import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIdempotentMutation } from '../../lib/use-idempotent-mutation';
import { Page } from '../../lib/types';
import { appConfigKeys } from '../app-config/hooks';
import { paymentKeys } from '../history/hooks';
import { walletKeys } from '../wallet/hooks';
import { rewardKeys } from './keys';
import { getRewardCards, getRewardSummary, redeemCoins, revealCard } from './api';
import { RewardCard } from './types';

export function useRewardSummary(enabled: boolean = true) {
  return useQuery({ queryKey: rewardKeys.summary, queryFn: getRewardSummary, enabled });
}

export function useRewardCards() {
  return useQuery({ queryKey: rewardKeys.cards, queryFn: getRewardCards });
}

export function useRevealCard() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(revealCard, {
    onSuccess: card => {
      queryClient.setQueryData<Page<RewardCard>>(rewardKeys.cards, current =>
        current ? { ...current, items: current.items.map(item => (item.id === card.id ? card : item)) } : current,
      );
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: rewardKeys.summary }),
        queryClient.invalidateQueries({ queryKey: appConfigKeys.config }),
      ]);
    },
  });
}

export function useRedeemCoins() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(redeemCoins, {
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: rewardKeys.all }),
        queryClient.invalidateQueries({ queryKey: walletKeys.wallet }),
        queryClient.invalidateQueries({ queryKey: paymentKeys.all }),
        queryClient.invalidateQueries({ queryKey: appConfigKeys.config }),
      ]),
  });
}
