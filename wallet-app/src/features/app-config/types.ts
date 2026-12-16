export type FeatureKey = 'SCAN_PAY' | 'ADD_MONEY' | 'PAY_AGAIN' | 'REWARDS' | 'SPENDS' | 'HOME_BANNERS' | 'HOME_HERO';

export type BannerArt = 'COINS' | 'SCAN' | 'WALLET' | 'SHIELD' | 'GIFT' | 'CHART' | 'RECEIPT';
export type BannerTone = 'NAVY' | 'CYAN' | 'GREEN' | 'AMBER';
export type BannerPlacement = 'HERO' | 'STRIP';
export type BannerLayout = 'CAROUSEL' | 'SINGLE';

export type HomeSlot = {
  layout: BannerLayout;
  autoAdvanceSeconds: number;
};
export type BannerTarget = 'ADD_MONEY' | 'SCAN' | 'REWARDS' | 'SPENDS' | 'HISTORY' | 'WALLET_PIN';

export type HomeBanner = {
  id: string;
  title: string;
  body: string;
  art: BannerArt;
  tone: BannerTone;
  ctaLabel?: string;
  ctaTarget?: BannerTarget;
  imageUrl?: string;
  placement: BannerPlacement;
};

export type AppConfig = {
  flags: Record<FeatureKey, boolean>;
  banners: HomeBanner[];
  slots?: Partial<Record<BannerPlacement, HomeSlot>>;
};
