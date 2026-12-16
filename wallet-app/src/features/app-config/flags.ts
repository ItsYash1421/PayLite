import { AppConfig, BannerPlacement, BannerTarget, FeatureKey, HomeBanner, HomeSlot } from './types';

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

export const DEFAULT_SLOT: HomeSlot = { layout: 'CAROUSEL', autoAdvanceSeconds: 5 };

export function slotOf(config: AppConfig | undefined, placement: BannerPlacement): HomeSlot {
  return config?.slots?.[placement] ?? DEFAULT_SLOT;
}

export function bannersIn(config: AppConfig | undefined, placement: BannerPlacement): HomeBanner[] {
  const banners = (config?.banners ?? []).filter(banner => (banner.placement ?? 'STRIP') === placement);
  return slotOf(config, placement).layout === 'SINGLE' ? banners.slice(0, 1) : banners;
}

export function autoAdvanceMs(slot: HomeSlot): number {
  return slot.layout === 'SINGLE' ? 0 : slot.autoAdvanceSeconds * 1000;
}
