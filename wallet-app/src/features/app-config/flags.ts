import { AppConfig, BannerTarget, FeatureKey } from './types';

export const ALL_ON: Record<FeatureKey, boolean> = {
  SCAN_PAY: true,
  ADD_MONEY: true,
  PAY_AGAIN: true,
  REWARDS: true,
  SPENDS: true,
  HOME_BANNERS: true,
  HOME_HERO: true,
};

export function flagsOf(config: AppConfig | undefined): Record<FeatureKey, boolean> {
  return { ...ALL_ON, ...config?.flags };
}

export const TARGET_FEATURE: Record<BannerTarget, FeatureKey | null> = {
  ADD_MONEY: 'ADD_MONEY',
  SCAN: 'SCAN_PAY',
  REWARDS: 'REWARDS',
  SPENDS: 'SPENDS',
  HISTORY: null,
  WALLET_PIN: null,
};

export function targetAvailable(target: BannerTarget | undefined, flags: Record<FeatureKey, boolean>): boolean {
  if (!target) {
    return false;
  }
  const feature = TARGET_FEATURE[target];
  return feature === null || flags[feature];
}
