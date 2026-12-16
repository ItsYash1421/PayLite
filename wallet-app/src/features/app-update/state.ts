import { InstalledRelease, LatestUpdate, LaunchInfo, UpdatePlan, UpdateState } from './types';

export const UPDATE_ROOT = 'ota';

type Binary = Pick<LaunchInfo, 'runtimeVersion' | 'binaryStamp'>;

export function emptyState({ runtimeVersion, binaryStamp }: Binary): UpdateState {
  return { runtimeVersion, binaryStamp, current: null, pending: null, pendingAttempts: 0, failed: [] };
}

export function parseState(raw: string | null, binary: Binary): UpdateState {
  if (!raw) {
    return emptyState(binary);
  }
  try {
    const state = JSON.parse(raw) as Partial<UpdateState>;
    if (state.runtimeVersion !== binary.runtimeVersion || state.binaryStamp !== binary.binaryStamp) {
      return emptyState(binary);
    }
    return {
      runtimeVersion: binary.runtimeVersion,
      binaryStamp: binary.binaryStamp,
      current: state.current ?? null,
      pending: state.pending ?? null,
      pendingAttempts: state.pendingAttempts ?? 0,
      failed: state.failed ?? [],
    };
  } catch {
    return emptyState(binary);
  }
}

export function confirmLaunch(state: UpdateState, launch: LaunchInfo): UpdateState {
  if (state.pending && launch.launchedReleaseId === state.pending.releaseId) {
    return { ...state, current: state.pending, pending: null, pendingAttempts: 0 };
  }
  return state;
}

export function planUpdate(state: UpdateState, latest: LatestUpdate | null): UpdatePlan {
  if (!latest) {
    return state.current || state.pending ? { kind: 'reset' } : { kind: 'none' };
  }
  const known = [state.current?.releaseId, state.pending?.releaseId, ...state.failed];
  return known.includes(latest.releaseId) ? { kind: 'none' } : { kind: 'download', update: latest };
}

export function releaseFolder(releaseId: string): string {
  return `${UPDATE_ROOT}/releases/${releaseId}`;
}

export function installedFrom(update: LatestUpdate): InstalledRelease {
  return {
    releaseId: update.releaseId,
    label: update.label,
    entryPath: `${releaseFolder(update.releaseId)}/${update.entryPath}`,
  };
}

export function stage(state: UpdateState, release: InstalledRelease): UpdateState {
  return { ...state, pending: release, pendingAttempts: 0 };
}

export function reset(state: UpdateState): UpdateState {
  return { ...state, current: null, pending: null, pendingAttempts: 0 };
}

export function releasesToKeep(state: UpdateState, launch: LaunchInfo): Set<string> {
  return new Set(
    [state.current?.releaseId, state.pending?.releaseId, launch.launchedReleaseId].filter(
      (id): id is string => Boolean(id),
    ),
  );
}

export function versionLabel(launch: LaunchInfo | undefined): string {
  if (!launch) {
    return 'GenzPay';
  }
  const update = launch.launchedLabel === null ? '' : ` · update ${launch.launchedLabel}`;
  return `GenzPay ${launch.runtimeVersion}${update}`;
}
