export type UpdateFile = { path: string; sha256: string; sizeBytes: number; url: string };

export type LatestUpdate = {
  releaseId: string;
  label: number;
  runtimeVersion: string;
  message: string;
  mandatory: boolean;
  entryPath: string;
  totalBytes: number;
  files: UpdateFile[];
};

export type InstalledRelease = { releaseId: string; label: number; entryPath: string };

export type UpdateState = {
  runtimeVersion: string;
  binaryStamp: string;
  current: InstalledRelease | null;
  pending: InstalledRelease | null;
  pendingAttempts: number;
  failed: string[];
};

export type LaunchInfo = {
  runtimeVersion: string;
  binaryStamp: string;
  launchedReleaseId: string | null;
  launchedLabel: number | null;
};

export type UpdatePlan = { kind: 'none' } | { kind: 'download'; update: LatestUpdate } | { kind: 'reset' };
