import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSpends } from './api';
import { SpendPeriod } from './types';

export const spendKeys = {
  all: ['spends'] as const,
  period: (period: SpendPeriod) => ['spends', period] as const,
};

export function useSpends(period: SpendPeriod) {
  return useQuery({
    queryKey: spendKeys.period(period),
    queryFn: () => getSpends(period),
    placeholderData: keepPreviousData,
  });
}
