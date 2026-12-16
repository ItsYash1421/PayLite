import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { fetchLatestUpdate } from './api';
import { launchInfo } from './native';
import { confirmLaunch, planUpdate, releasesToKeep, reset, stage } from './state';
import { download, prune, readState, writeState } from './storage';
import { LatestUpdate, LaunchInfo } from './types';

const CHECK_EVERY_MS = 10 * 60_000;

export const appUpdateKeys = { launch: ['app-update', 'launch'] as const };

export function useLaunchInfo() {
  return useQuery({ queryKey: appUpdateKeys.launch, queryFn: launchInfo, staleTime: Infinity });
}

async function settleLaunch(launch: LaunchInfo) {
  const state = confirmLaunch(await readState(launch), launch);
  await writeState(state);
  await prune(releasesToKeep(state, launch));
}

async function checkForUpdate(launch: LaunchInfo): Promise<LatestUpdate | null> {
  const latest = (await fetchLatestUpdate(launch.runtimeVersion, launch.launchedLabel)) ?? null;
  const state = await readState(launch);
  const plan = planUpdate(state, latest);
  if (plan.kind === 'reset') {
    await writeState(reset(state));
    return null;
  }
  if (plan.kind === 'none') {
    return null;
  }
  const installed = await download(plan.update);
  await writeState(stage(await readState(launch), installed));
  await prune(releasesToKeep(stage(state, installed), launch));
  return plan.update;
}

export function useAppUpdates(enabled = !__DEV__) {
  const [ready, setReady] = useState<LatestUpdate | null>(null);
  const lastCheck = useRef(0);
  const running = useRef(false);

  const check = useCallback(async (launch: LaunchInfo) => {
    if (running.current || Date.now() - lastCheck.current < CHECK_EVERY_MS) {
      return;
    }
    running.current = true;
    lastCheck.current = Date.now();
    try {
      const staged = await checkForUpdate(launch);
      if (staged?.mandatory) {
        setReady(staged);
      }
    } catch {
      lastCheck.current = 0;
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let launch: LaunchInfo | null = null;
    launchInfo()
      .then(async info => {
        launch = info;
        await settleLaunch(info);
        await check(info);
      })
      .catch(() => undefined);
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active' && launch) {
        check(launch);
      }
    });
    return () => subscription.remove();
  }, [enabled, check]);

  return ready;
}
