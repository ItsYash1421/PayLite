import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { newIdempotencyKey } from './ids';

type Options<TResult> = {
  onSuccess?: (result: TResult) => unknown;
};

export function useIdempotentMutation<TInput, TResult>(
  send: (input: TInput, idempotencyKey: string) => Promise<TResult>,
  { onSuccess }: Options<TResult> = {},
) {
  const idempotencyKey = useRef<string | null>(null);
  return useMutation({
    mutationFn: (input: TInput) => {
      idempotencyKey.current ??= newIdempotencyKey();
      return send(input, idempotencyKey.current);
    },
    onSuccess: result => {
      idempotencyKey.current = null;
      return onSuccess?.(result);
    },
  });
}
