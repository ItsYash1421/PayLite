import { isApiError } from './api-client';
import { newIdempotencyKey } from './ids';

export type IdempotencyKeeper = {
  keyFor: (input: unknown) => string;
  release: () => void;
  releaseAfter: (error: unknown) => void;
};

export function createIdempotencyKeeper(): IdempotencyKeeper {
  let attempt: { fingerprint: string; key: string } | null = null;
  return {
    keyFor(input) {
      const fingerprint = JSON.stringify(input);
      if (attempt?.fingerprint !== fingerprint) {
        attempt = { fingerprint, key: newIdempotencyKey() };
      }
      return attempt.key;
    },
    release() {
      attempt = null;
    },
    releaseAfter(error) {
      if (isApiError(error)) {
        attempt = null;
      }
    },
  };
}
