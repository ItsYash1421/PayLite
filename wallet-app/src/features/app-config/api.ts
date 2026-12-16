import { api } from '../../lib/api-client';
import { AppConfig } from './types';

export function getAppConfig(): Promise<AppConfig> {
  return api.get('/api/v1/app/config');
}
