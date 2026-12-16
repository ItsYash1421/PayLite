import { NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { authHeaders, failedResponse } from './api-client';
import { API_BASE_URL } from './config';

export type DownloadedFile = { path: string; mime: string; name: string };

const SAVE_FOLDER = 'GenzPay';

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
  return { path: response.path() ?? target, mime, name: fileName };
}

export function openFile(file: DownloadedFile): Promise<void> {
  return ReactNativeBlobUtil.open.file(file.path, { mime: file.mime });
}

export async function shareFile(file: DownloadedFile, title: string): Promise<void> {
  if (Platform.OS === 'android') {
    await NativeModules.FileShare.share(file.path, file.mime, title);
    return;
  }
  await Share.share({ url: `file://${file.path}`, title });
}

export async function saveFile(file: DownloadedFile, folder: string): Promise<string> {
  if (Platform.OS === 'android') {
    await ReactNativeBlobUtil.media.copyToMediaStore(
      { name: file.name, parentFolder: `${SAVE_FOLDER}/${folder}`, mime: file.mime },
      'Download',
      file.path,
    );
    return `Downloads › ${SAVE_FOLDER} › ${folder}`;
  }
  const directory = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${folder}`;
  if (!(await ReactNativeBlobUtil.fs.isDir(directory))) {
    await ReactNativeBlobUtil.fs.mkdir(directory);
  }
  const target = `${directory}/${file.name}`;
  if (await ReactNativeBlobUtil.fs.exists(target)) {
    await ReactNativeBlobUtil.fs.unlink(target);
  }
  await ReactNativeBlobUtil.fs.cp(file.path, target);
  return `Files › On My iPhone › ${SAVE_FOLDER} › ${folder}`;
}
