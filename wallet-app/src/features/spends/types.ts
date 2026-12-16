export type SpendPeriod = 'WEEK' | 'MONTH' | 'YEAR';

export type SpendBucket = { start: string; totalPaise: number; count: number };
export type SpendCategory = { category: string; totalPaise: number; count: number };
export type SpendShop = { merchantId: string; name: string; totalPaise: number; count: number };

export type Spends = {
  period: SpendPeriod;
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
