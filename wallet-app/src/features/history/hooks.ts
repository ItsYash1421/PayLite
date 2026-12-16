import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { downloadReceipt, downloadStatement, getPayment, HISTORY_PAGE_SIZE, listPayments, RECENT_COUNT, StatementFormat } from './api';
import { DayRange } from '../../lib/calendar';
import { saveFile, shareFile } from '../../lib/download';

export const paymentKeys = {
  all: ['payments'] as const,
  recent: ['payments', 'recent'] as const,
  history: (range?: DayRange) => ['payments', 'history', range?.from ?? 'all', range?.to ?? 'all'] as const,
  detail: (id: string) => ['payments', 'detail', id] as const,
};

export function useRecentPayments() {
  return useQuery({ queryKey: paymentKeys.recent, queryFn: () => listPayments(0, RECENT_COUNT) });
}

export function usePaymentHistory(range?: DayRange) {
  return useInfiniteQuery({
    queryKey: paymentKeys.history(range),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listPayments(pageParam, HISTORY_PAGE_SIZE, range),
    placeholderData: keepPreviousData,
    getNextPageParam: last => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });
}

export function usePayment(paymentId: string) {
  return useQuery({ queryKey: paymentKeys.detail(paymentId), queryFn: () => getPayment(paymentId) });
}

export function useStatementDownload() {
  return useMutation({
    mutationFn: ({ range, format }: { range: DayRange; format: StatementFormat }) => downloadStatement(range, format),
  });
}

export type ReceiptAction = 'share' | 'save';

export function useReceipt(paymentId: string) {
  return useMutation({
    mutationFn: async (action: ReceiptAction): Promise<string | undefined> => {
      const file = await downloadReceipt(paymentId);
      if (action === 'share') {
        await shareFile(file, 'GenzPay payment receipt');
        return undefined;
      }
      return saveFile(file, 'Receipts');
    },
  });
}
