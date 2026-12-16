import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_DIR = resolve(APP_DIR, '..');

const PLATFORMS = {
  ios: { api: 'IOS', entry: 'main.jsbundle', runtimeVersion: iosVersion },
  android: { api: 'ANDROID', entry: 'index.android.bundle', runtimeVersion: androidVersion },
};

const HERMESC_FOLDERS = { darwin: 'osx-bin', linux: 'linux64-bin', win32: 'win64-bin' };

function fail(message) {
  console.error(message);
  process.exit(1);
}

function iosVersion() {
  const project = readFileSync(join(APP_DIR, 'ios/GenzPay.xcodeproj/project.pbxproj'), 'utf8');
  return project.match(/MARKETING_VERSION = ([^;]+);/)?.[1].trim();
}

function androidVersion() {
  const gradle = readFileSync(join(APP_DIR, 'android/app/build.gradle'), 'utf8');
  return gradle.match(/versionName "([^"]+)"/)?.[1];
}

function readEnv() {
  const env = {};
  for (const line of readFileSync(join(REPO_DIR, '.env'), 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match) {
      env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
  return env;
}

function build(platform, outDir) {
  const entry = join(outDir, PLATFORMS[platform].entry);
  const source = `${entry}.js`;
  execFileSync(
    'npx',
    ['react-native', 'bundle', '--platform', platform, '--dev', 'false', '--minify', 'false', '--entry-file', 'index.js',
      '--bundle-output', source, '--assets-dest', outDir, '--reset-cache'],
    { cwd: APP_DIR, stdio: 'inherit' },
  );
  const hermesc = join(APP_DIR, 'node_modules/hermes-compiler/hermesc', HERMESC_FOLDERS[process.platform], 'hermesc');
  execFileSync(hermesc, ['-emit-binary', '-O', '-w', '-out', entry, source], { stdio: 'inherit' });
  rmSync(source);
}

function filesIn(folder) {
  return readdirSync(folder).flatMap(name => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

function manifestOf(outDir) {
  return filesIn(outDir).map(path => {
    const bytes = readFileSync(path);
    return {
      path: relative(outDir, path).split('\\').join('/'),
      sha256: createHash('sha256').update(bytes).digest('hex'),
      sizeBytes: bytes.length,
      bytes,
    };
  });
}

async function call(apiBase, method, path, { token, json, bytes } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (method !== 'GET' && !path.endsWith('/auth/login')) {
    headers['Idempotency-Key'] = randomUUID();
  }
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (bytes !== undefined) {
    headers['Content-Type'] = 'application/octet-stream';
  }
  const response = await fetch(apiBase + path, {
    method,
    headers,
    body: json !== undefined ? JSON.stringify(json) : bytes,
  });
  const text = await response.text();
  if (!response.ok) {
    fail(`${method} ${path} answered ${response.status}: ${text}`);
  }
  return text ? JSON.parse(text) : undefined;
}

async function main() {
  const { values } = parseArgs({
    options: {
      platform: { type: 'string' },
      message: { type: 'string' },
      mandatory: { type: 'boolean', default: false },
      api: { type: 'string', default: process.env.GENZPAY_API_URL ?? 'http://localhost:8080' },
    },
  });
  const target = PLATFORMS[values.platform];
  if (!target) {
    fail('Pass --platform ios or --platform android');
  }
  if (!values.message) {
    fail('Pass --message "what this update changes"');
  }
  const runtimeVersion = target.runtimeVersion();
  const env = readEnv();
  if (!env.GENZPAY_ADMIN_EMAIL || !env.GENZPAY_ADMIN_PASSWORD) {
    fail('Set GENZPAY_ADMIN_EMAIL and GENZPAY_ADMIN_PASSWORD in .env');
  }

  const outDir = mkdtempSync(join(tmpdir(), 'genzpay-update-'));
  try {
    build(values.platform, outDir);
    const files = manifestOf(outDir);
    const { accessToken } = await call(values.api, 'POST', '/api/v1/auth/login', {
      json: { email: env.GENZPAY_ADMIN_EMAIL, password: env.GENZPAY_ADMIN_PASSWORD },
    });
    const draft = await call(values.api, 'POST', '/api/v1/admin/app-releases', {
      token: accessToken,
      json: {
        platform: target.api,
        runtimeVersion,
        message: values.message,
        mandatory: values.mandatory,
        entryPath: target.entry,
        files: files.map(({ path, sha256, sizeBytes }) => ({ path, sha256, sizeBytes })),
      },
    });
    const missing = new Set(draft.missingFiles);
    for (const file of files.filter(candidate => missing.has(candidate.sha256))) {
      await call(values.api, 'PUT', `/api/v1/admin/app-update-blobs/${file.sha256}`, {
        token: accessToken,
        bytes: file.bytes,
      });
    }
    const release = await call(values.api, 'POST', `/api/v1/admin/app-releases/${draft.id}/publish`, {
      token: accessToken,
      json: {},
    });
    const uploaded = draft.missingFiles.length;
    console.log(
      `Published ${values.platform} update ${release.label} for app ${runtimeVersion}: ` +
        `${files.length} files, ${uploaded} uploaded, ${(release.totalBytes / 1024).toFixed(0)} KB`,
    );
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

main();
