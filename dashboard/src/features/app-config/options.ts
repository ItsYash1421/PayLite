import type { BannerArt, BannerAudience, BannerPlacement, BannerTarget, BannerTone, FeatureFlagKey } from "./types";

export const FLAG_LABELS: Record<FeatureFlagKey, string> = {
  SCAN_PAY: "Scan & pay",
  ADD_MONEY: "Add money",
  PAY_AGAIN: "Pay again",
  REWARDS: "Coins & rewards",
  SPENDS: "Spends tab",
  HOME_BANNERS: "Home banners",
  HOME_HERO: "Home cover",
};

export const PLACEMENT_OPTIONS: { value: BannerPlacement; label: string }[] = [
  { value: "STRIP", label: "Strip below the actions" },
  { value: "HERO", label: "Cover at the top" },
];

export const ART_OPTIONS: { value: BannerArt; label: string }[] = [
  { value: "COINS", label: "Coins" },
  { value: "SCAN", label: "Scan" },
  { value: "WALLET", label: "Wallet" },
  { value: "SHIELD", label: "Safety" },
  { value: "GIFT", label: "Gift" },
  { value: "CHART", label: "Chart" },
  { value: "RECEIPT", label: "Receipt" },
];

export const TONE_OPTIONS: { value: BannerTone; label: string }[] = [
  { value: "NAVY", label: "Navy" },
  { value: "CYAN", label: "Cyan" },
  { value: "GREEN", label: "Green" },
  { value: "AMBER", label: "Amber" },
];

export const AUDIENCE_OPTIONS: { value: BannerAudience; label: string }[] = [
  { value: "EVERYONE", label: "Everyone" },
  { value: "NO_PAYMENTS", label: "Never paid a shop" },
  { value: "HAS_PAYMENTS", label: "Has paid a shop" },
  { value: "HAS_COINS", label: "Has coins to spend" },
];

export const TARGET_OPTIONS: { value: BannerTarget | ""; label: string }[] = [
  { value: "", label: "No button" },
  { value: "SCAN", label: "Scan & pay" },
  { value: "ADD_MONEY", label: "Add money" },
  { value: "REWARDS", label: "Rewards" },
  { value: "SPENDS", label: "Spends" },
  { value: "HISTORY", label: "History" },
  { value: "WALLET_PIN", label: "Wallet PIN" },
];

export function labelOf<T extends string>(options: { value: T | ""; label: string }[], value: T): string {
  return options.find((option) => option.value === value)?.label ?? value;
}
