import { api } from '../../lib/api-client';

export type PinStatus = { set: boolean; attemptsLeft: number; lockedUntil?: string };

export function getPinStatus(): Promise<PinStatus> {
  return api.get('/api/v1/wallet/pin');
}

export function setPin(input: { pin: string; currentPin?: string }, idempotencyKey: string): Promise<PinStatus> {
  return api.post('/api/v1/wallet/pin', input, { idempotencyKey });
}
