import { useQuery } from '@tanstack/react-query';
import { useIdempotentMutation } from '../../lib/use-idempotent-mutation';
import { findMerchant, pay } from './api';

export function useMerchant(address: string | null) {
  return useQuery({
    queryKey: ['merchant', address],
    queryFn: () => findMerchant(address as string),
    enabled: address !== null,
    staleTime: 60_000,
  });
}

export function usePay() {
  return useIdempotentMutation(pay);
}
