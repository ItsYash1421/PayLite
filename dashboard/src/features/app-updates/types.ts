export type AppPlatform = "IOS" | "ANDROID";

export type AppReleaseStatus = "DRAFT" | "ACTIVE" | "ROLLED_BACK";

export type AppRelease = {
  id: string;
  platform: AppPlatform;
  runtimeVersion: string;
  label: number | null;
  status: AppReleaseStatus;
  message: string;
  mandatory: boolean;
  entryPath: string;
  fileCount: number;
  totalBytes: number;
  missingFiles: string[];
  createdAt: string;
  publishedAt: string | null;
  rolledBackAt: string | null;
};
