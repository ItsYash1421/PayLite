import { NativeModules } from 'react-native';
import { LaunchInfo } from './types';

type AppUpdateModule = { launchInfo(): Promise<LaunchInfo>; restart(): void };

const appUpdate: AppUpdateModule | undefined = NativeModules.AppUpdate;

const NO_UPDATE_SUPPORT: LaunchInfo = {
  runtimeVersion: '0',
  binaryStamp: '0',
  launchedReleaseId: null,
  launchedLabel: null,
};

export function launchInfo(): Promise<LaunchInfo> {
  return appUpdate ? appUpdate.launchInfo() : Promise.resolve(NO_UPDATE_SUPPORT);
}

export function restartApp() {
  appUpdate?.restart();
}
