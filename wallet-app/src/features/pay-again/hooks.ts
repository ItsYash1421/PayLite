import { useQuery } from '@tanstack/react-query';
import { getPayees } from './api';

export const payeeKeys = { all: ['payees'] as const };

export function usePayees(enabled: boolean) {
  return useQuery({ queryKey: payeeKeys.all, queryFn: getPayees, enabled });
}
