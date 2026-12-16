import { api } from '../../lib/api-client';
import { Page } from '../../lib/types';
import { Redemption, RewardCard, RewardSummary } from './types';

export function getRewardSummary(): Promise<RewardSummary> {
  return api.get('/api/v1/rewards');
}

export function getRewardCards(): Promise<Page<RewardCard>> {
  return api.get('/api/v1/rewards/cards?size=50');
}

export function revealCard(cardId: string, idempotencyKey: string): Promise<RewardCard> {
  return api.post(`/api/v1/rewards/cards/${cardId}/reveal`, {}, { idempotencyKey });
}

export function redeemCoins(coins: number, idempotencyKey: string): Promise<Redemption> {
  return api.post('/api/v1/rewards/redeem', { coins }, { idempotencyKey });
}
