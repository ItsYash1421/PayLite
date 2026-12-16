import { api } from '../../lib/api-client';
import { SpendPeriod, Spends } from './types';

export function getSpends(period: SpendPeriod): Promise<Spends> {
  return api.get(`/api/v1/spends?period=${period}`);
}
