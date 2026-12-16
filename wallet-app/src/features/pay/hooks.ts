import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { isApiError } from '../../lib/api-client';
import { newIdempotencyKey } from '../../lib/ids';
import { findMerchant, pay, PayInput } from './api';

export function useMerchant(address: string | null) {
  return useQuery({
    queryKey: ['merchant', address],
    queryFn: () => findMerchant(address as string),
    enabled: address !== null,
    staleTime: 60_000,
  });
}

export function usePay() {
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  return useMutation({
    mutationFn: (input: PayInput) => {
      const fingerprint = JSON.stringify(input);
      if (attempt.current?.fingerprint !== fingerprint) {
        attempt.current = { fingerprint, key: newIdempotencyKey() };
      }
      return pay(input, attempt.current.key);
    },
    onSuccess: () => {
      attempt.current = null;
    },
    onError: error => {
      if (isApiError(error)) {
        attempt.current = null;
      }
    },
  });
}
