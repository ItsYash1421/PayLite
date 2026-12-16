export type FeatureFlagKey = "SCAN_PAY" | "ADD_MONEY" | "PAY_AGAIN" | "REWARDS" | "SPENDS" | "HOME_BANNERS" | "HOME_HERO";

export type FeatureFlag = {
  key: FeatureFlagKey;
  enabled: boolean;
  description: string;
  updatedAt: string;
};

export type BannerArt = "COINS" | "SCAN" | "WALLET" | "SHIELD" | "GIFT" | "CHART" | "RECEIPT";
export type BannerTone = "NAVY" | "CYAN" | "GREEN" | "AMBER";
export type BannerAudience = "EVERYONE" | "NO_PAYMENTS" | "HAS_PAYMENTS" | "HAS_COINS";
export type BannerPlacement = "HERO" | "STRIP";
export type BannerTarget = "ADD_MONEY" | "SCAN" | "REWARDS" | "SPENDS" | "HISTORY" | "WALLET_PIN";

export type BannerInput = {
  title: string;
  body: string;
  art: BannerArt;
  tone: BannerTone;
  ctaLabel?: string;
  ctaTarget?: BannerTarget;
  imageUrl?: string;
  imageId?: string;
  placement: BannerPlacement;
  audience: BannerAudience;
  priority: number;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
};

export type Banner = BannerInput & {
  id: string;
  imagePath?: string;
  updatedAt: string;
};

export type BannerImage = {
  id: string;
  name: string;
  contentType: string;
  width: number;
  height: number;
  sizeBytes: number;
  url: string;
  createdAt: string;
};

export type BannerLayout = "CAROUSEL" | "SINGLE";

export type BannerSlotInput = {
  layout: BannerLayout;
  autoAdvanceSeconds: number;
  maxBanners: number;
};

export type BannerSlot = BannerSlotInput & {
  placement: BannerPlacement;
  updatedAt: string;
};
