import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIdempotentMutation } from '../../lib/use-idempotent-mutation';
import { getPinStatus, setPin } from './api';

export const pinKeys = { status: ['pin'] as const };

export function usePinStatus(enabled = true) {
  return useQuery({ queryKey: pinKeys.status, queryFn: getPinStatus, enabled });
}

export function useSetPin() {
  const queryClient = useQueryClient();
  return useIdempotentMutation(setPin, {
    onSuccess: status => queryClient.setQueryData(pinKeys.status, status),
  });
}
