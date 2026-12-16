import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { getAppConfig } from './api';
import { flagsOf } from './flags';
import { FeatureKey } from './types';

export const appConfigKeys = { config: ['app-config'] as const };

const CONFIG_FRESH_MS = 60_000;

export function useAppConfig() {
  return useQuery({ queryKey: appConfigKeys.config, queryFn: getAppConfig, staleTime: CONFIG_FRESH_MS });
}

export function useFlags(): Record<FeatureKey, boolean> {
  return flagsOf(useAppConfig().data);
}

export function useRefreshConfigOnForeground() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        queryClient.invalidateQueries({ queryKey: appConfigKeys.config });
      }
    });
    return () => subscription.remove();
  }, [queryClient]);
}
