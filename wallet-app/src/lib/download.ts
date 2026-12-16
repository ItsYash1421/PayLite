import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { authHeaders, failedResponse } from './api-client';
import { API_BASE_URL } from './config';

export type DownloadedFile = { path: string; mime: string };

export async function downloadFile(path: string, fileName: string, mime: string): Promise<DownloadedFile> {
  const target = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;
  const response = await ReactNativeBlobUtil.config({ path: target, overwrite: true }).fetch(
    'GET',
    API_BASE_URL + path,
    { Accept: mime, ...authHeaders() },
  );
  const status = response.info().status;
  if (status >= 400) {
    const body = await ReactNativeBlobUtil.fs.readFile(target, 'utf8').catch(() => '');
    await ReactNativeBlobUtil.fs.unlink(target).catch(() => undefined);
    throw failedResponse(status, body);
  }
  return { path: response.path() ?? target, mime };
}

export function openFile(file: DownloadedFile): Promise<void> {
  return Platform.OS === 'ios'
    ? ReactNativeBlobUtil.ios.previewDocument(file.path)
    : ReactNativeBlobUtil.android.actionViewIntent(file.path, file.mime);
}
