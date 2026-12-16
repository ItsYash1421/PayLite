export type DailyVolume = {
  date: string;
  volumePaise: number;
  capturedCount: number;
};

export type MerchantOverview = {
  timezone: string;
  from: string;
  to: string;
  volumePaise: number;
  capturedCount: number;
  failedCount: number;
  successRate?: number;
  refundedPaise: number;
  feesPaise: number;
  netPaise: number;
  daily: DailyVolume[];
};

export type Balance = {
  accountId: string;
  accountType: string;
  balancePaise: number;
  balanceDisplay: string;
  currency: string;
};

export type OverviewRange = "7" | "14" | "30";

export const RANGE_OPTIONS: { value: OverviewRange; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];
