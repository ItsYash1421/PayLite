export type PresetSpendPeriod = 'WEEK' | 'MONTH' | 'YEAR';
export type SpendPeriod = PresetSpendPeriod | 'CUSTOM';
export type BucketUnit = 'DAY' | 'WEEK' | 'MONTH';

export type SpendBucket = { start: string; totalPaise: number; count: number };
export type SpendCategory = { category: string; totalPaise: number; count: number };
export type SpendShop = { merchantId: string; name: string; totalPaise: number; count: number };

export type Spends = {
  period: SpendPeriod;
  bucketUnit: BucketUnit;
  timezone: string;
  from: string;
  to: string;
  totalPaise: number;
  totalDisplay: string;
  paymentCount: number;
  previousTotalPaise: number;
  buckets: SpendBucket[];
  categories: SpendCategory[];
  topShops: SpendShop[];
};
