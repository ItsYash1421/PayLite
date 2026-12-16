import {
  confirmLaunch,
  emptyState,
  installedFrom,
  parseState,
  planUpdate,
  releasesToKeep,
  reset,
  stage,
  versionLabel,
} from './state';
import { LatestUpdate, LaunchInfo } from './types';

const latest = (releaseId: string, label: number): LatestUpdate => ({
  releaseId,
  label,
  runtimeVersion: '1.0',
  message: 'Fixes',
  mandatory: false,
  entryPath: 'index.android.bundle',
  totalBytes: 10,
  files: [],
});

const BINARY = { runtimeVersion: '1.0', binaryStamp: '100' };

const launched = (releaseId: string | null): LaunchInfo => ({
  ...BINARY,
  launchedReleaseId: releaseId,
  launchedLabel: null,
});

describe('app update state', () => {
  it('starts empty when nothing is stored, the file is broken or the app binary changed', () => {
    expect(parseState(null, BINARY)).toEqual(emptyState(BINARY));
    expect(parseState('{not json', BINARY)).toEqual(emptyState(BINARY));
    const installed = { ...emptyState(BINARY), current: installedFrom(latest('a', 1)) };
    expect(parseState(JSON.stringify(installed), BINARY)).toEqual(installed);
    const olderVersion = { ...installed, runtimeVersion: '0.9' };
    expect(parseState(JSON.stringify(olderVersion), BINARY)).toEqual(emptyState(BINARY));
    const sameVersionNewBuild = { ...installed, binaryStamp: '99' };
    expect(parseState(JSON.stringify(sameVersionNewBuild), BINARY)).toEqual(emptyState(BINARY));
  });

  it('downloads a release it has not seen and ignores ones it has, including ones that crashed', () => {
    const state = { ...stage(emptyState(BINARY), installedFrom(latest('b', 2))), failed: ['c'] };
    expect(planUpdate(state, latest('b', 2))).toEqual({ kind: 'none' });
    expect(planUpdate(state, latest('c', 3))).toEqual({ kind: 'none' });
    expect(planUpdate(state, latest('d', 4))).toEqual({ kind: 'download', update: latest('d', 4) });
  });

  it('goes back to the built-in bundle when the server has no live release', () => {
    const installed = { ...emptyState(BINARY), current: installedFrom(latest('a', 1)) };
    expect(planUpdate(installed, null)).toEqual({ kind: 'reset' });
    expect(planUpdate(emptyState(BINARY), null)).toEqual({ kind: 'none' });
    expect(reset(installed).current).toBeNull();
  });

  it('promotes a pending release only once it has actually launched', () => {
    const pending = stage(emptyState(BINARY), installedFrom(latest('a', 1)));
    expect(confirmLaunch(pending, launched(null))).toBe(pending);
    const confirmed = confirmLaunch(pending, launched('a'));
    expect(confirmed.current?.releaseId).toBe('a');
    expect(confirmed.pending).toBeNull();
  });

  it('stores the entry bundle inside the release folder and keeps only folders still in use', () => {
    expect(installedFrom(latest('a', 1)).entryPath).toBe('ota/releases/a/index.android.bundle');
    const state = stage({ ...emptyState(BINARY), current: installedFrom(latest('a', 1)) }, installedFrom(latest('b', 2)));
    expect([...releasesToKeep(state, launched('z'))].sort()).toEqual(['a', 'b', 'z']);
  });

  it('names the running update in the version line', () => {
    expect(versionLabel(undefined)).toBe('GenzPay');
    expect(versionLabel(launched(null))).toBe('GenzPay 1.0');
    expect(versionLabel({ ...launched('a'), launchedLabel: 3 })).toBe('GenzPay 1.0 · update 3');
  });
});
