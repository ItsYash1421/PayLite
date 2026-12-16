import ReactNativeBlobUtil from 'react-native-blob-util';
import { API_BASE_URL } from '../../lib/config';
import { installedFrom, parseState, releaseFolder, UPDATE_ROOT } from './state';
import { InstalledRelease, LatestUpdate, LaunchInfo, UpdateFile, UpdateState } from './types';

const { fs } = ReactNativeBlobUtil;
const root = `${fs.dirs.DocumentDir}/${UPDATE_ROOT}`;
const stateFile = `${root}/state.json`;
const releasesDir = `${root}/releases`;

async function ensureFolder(path: string) {
  if (!(await fs.isDir(path))) {
    await fs.mkdir(path);
  }
}

async function ensureParents(path: string) {
  const parts = path.slice(fs.dirs.DocumentDir.length + 1).split('/').slice(0, -1);
  let folder = fs.dirs.DocumentDir;
  for (const part of parts) {
    folder = `${folder}/${part}`;
    await ensureFolder(folder);
  }
}

export async function readState(launch: LaunchInfo): Promise<UpdateState> {
  const raw = (await fs.exists(stateFile)) ? await fs.readFile(stateFile, 'utf8') : null;
  return parseState(raw, launch);
}

export async function writeState(state: UpdateState) {
  await ensureFolder(root);
  await fs.writeFile(stateFile, JSON.stringify(state), 'utf8');
}

async function downloadFile(folder: string, file: UpdateFile) {
  const target = `${folder}/${file.path}`;
  await ensureParents(target);
  const response = await ReactNativeBlobUtil.config({ path: target, overwrite: true }).fetch('GET', API_BASE_URL + file.url);
  if (response.info().status !== 200) {
    throw new Error(`Update file ${file.path} answered ${response.info().status}`);
  }
  if ((await fs.hash(target, 'sha256')) !== file.sha256) {
    throw new Error(`Update file ${file.path} failed its integrity check`);
  }
}

export async function download(update: LatestUpdate): Promise<InstalledRelease> {
  const folder = `${fs.dirs.DocumentDir}/${releaseFolder(update.releaseId)}`;
  try {
    for (const file of update.files) {
      await downloadFile(folder, file);
    }
    return installedFrom(update);
  } catch (error) {
    await fs.unlink(folder).catch(() => undefined);
    throw error;
  }
}

export async function prune(keep: Set<string>) {
  if (!(await fs.isDir(releasesDir))) {
    return;
  }
  const folders = await fs.ls(releasesDir);
  await Promise.all(
    folders.filter(name => !keep.has(name)).map(name => fs.unlink(`${releasesDir}/${name}`).catch(() => undefined)),
  );
}
