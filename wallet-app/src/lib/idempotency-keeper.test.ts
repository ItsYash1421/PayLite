import { ApiError } from './api-client';
import { createIdempotencyKeeper } from './idempotency-keeper';

const serverRefusal = () => new ApiError(422, { code: 'WEAK_PIN', message: 'Pick another PIN' });

describe('createIdempotencyKeeper', () => {
  it('reuses the key when the same input is retried after a network failure', () => {
    const keeper = createIdempotencyKeeper();
    const first = keeper.keyFor({ pin: '2580' });
    keeper.releaseAfter(new TypeError('Network request failed'));
    expect(keeper.keyFor({ pin: '2580' })).toBe(first);
  });

  it('issues a new key after the server answered with an error', () => {
    const keeper = createIdempotencyKeeper();
    const first = keeper.keyFor({ pin: '1111' });
    keeper.releaseAfter(serverRefusal());
    expect(keeper.keyFor({ pin: '1111' })).not.toBe(first);
  });

  it('issues a new key when the input changes', () => {
    const keeper = createIdempotencyKeeper();
    const first = keeper.keyFor({ pin: '1111' });
    expect(keeper.keyFor({ pin: '2580' })).not.toBe(first);
  });

  it('issues a new key after a success', () => {
    const keeper = createIdempotencyKeeper();
    const first = keeper.keyFor({ amountPaise: 500 });
    keeper.release();
    expect(keeper.keyFor({ amountPaise: 500 })).not.toBe(first);
  });
});
