import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { createIdempotencyKeeper } from './idempotency-keeper';

type Options<TResult> = {
  onSuccess?: (result: TResult) => unknown;
};

export function useIdempotencyKeeper() {
  const [keeper] = useState(createIdempotencyKeeper);
  return keeper;
}

export function useIdempotentMutation<TInput, TResult>(
  send: (input: TInput, idempotencyKey: string) => Promise<TResult>,
  { onSuccess }: Options<TResult> = {},
) {
  const keeper = useIdempotencyKeeper();
  return useMutation({
    mutationFn: (input: TInput) => send(input, keeper.keyFor(input)),
    onSuccess: result => {
      keeper.release();
      return onSuccess?.(result);
    },
    onError: keeper.releaseAfter,
  });
}
