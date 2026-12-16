import { Platform } from 'react-native';
import { api } from '../../lib/api-client';
import { LatestUpdate } from './types';

export function fetchLatestUpdate(runtimeVersion: string, currentLabel: number | null) {
  const query = new URLSearchParams({ platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID', runtimeVersion });
  if (currentLabel !== null) {
    query.set('currentLabel', String(currentLabel));
  }
  return api.get<LatestUpdate | undefined>(`/api/v1/app-updates/latest?${query.toString()}`, { token: null });
}
