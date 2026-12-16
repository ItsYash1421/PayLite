import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getPayment, HISTORY_PAGE_SIZE, listPayments, RECENT_COUNT } from './api';

export const paymentKeys = {
  all: ['payments'] as const,
  recent: ['payments', 'recent'] as const,
  history: ['payments', 'history'] as const,
  detail: (id: string) => ['payments', 'detail', id] as const,
};

export function useRecentPayments() {
  return useQuery({ queryKey: paymentKeys.recent, queryFn: () => listPayments(0, RECENT_COUNT) });
}

export function usePaymentHistory() {
  return useInfiniteQuery({
    queryKey: paymentKeys.history,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listPayments(pageParam, HISTORY_PAGE_SIZE),
    getNextPageParam: last => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });
}

export function usePayment(paymentId: string) {
  return useQuery({ queryKey: paymentKeys.detail(paymentId), queryFn: () => getPayment(paymentId) });
}
