export type RewardCardStatus = 'LOCKED' | 'REVEALED';

export type RewardCard = {
  id: string;
  status: RewardCardStatus;
  coins?: number;
  paymentId: string;
  paymentAmountPaise: number;
  merchantName?: string;
  createdAt: string;
  revealedAt?: string;
};

export type RewardSummary = {
  coins: number;
  coinsValuePaise: number;
  coinsValueDisplay: string;
  lockedCards: number;
  coinValuePaise: number;
  minRedeemCoins: number;
};

export type Redemption = {
  redemptionId: string;
  coinsRedeemed: number;
  amountPaise: number;
  amountDisplay: string;
  coinsLeft: number;
};
