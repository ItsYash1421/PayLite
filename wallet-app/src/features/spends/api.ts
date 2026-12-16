import { api } from '../../lib/api-client';
import { SpendChoice } from './present';
import { Spends } from './types';

export function getSpends(choice: SpendChoice): Promise<Spends> {
  const query =
    choice.kind === 'custom' ? `from=${choice.range.from}&to=${choice.range.to}` : `period=${choice.period}`;
  return api.get(`/api/v1/spends?${query}`);
}
