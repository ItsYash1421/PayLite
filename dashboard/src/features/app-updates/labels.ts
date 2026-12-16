import type { BadgeTone } from "@/components/ui";
import type { AppPlatform, AppRelease, AppReleaseStatus } from "./types";

export const PLATFORM_LABELS: Record<AppPlatform, string> = { IOS: "iOS", ANDROID: "Android" };

export const STATUS_LOOK: Record<AppReleaseStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: "Uploading", tone: "neutral" },
  ACTIVE: { label: "Live", tone: "success" },
  ROLLED_BACK: { label: "Rolled back", tone: "danger" },
};

export function releaseName(release: AppRelease): string {
  const label = release.label === null ? "draft" : `update ${release.label}`;
  return `${PLATFORM_LABELS[release.platform]} ${release.runtimeVersion} · ${label}`;
}

export function servingReleaseIds(releases: AppRelease[]): Set<string> {
  const newest = new Map<string, AppRelease>();
  for (const release of releases) {
    if (release.status !== "ACTIVE" || release.label === null) {
      continue;
    }
    const line = `${release.platform}/${release.runtimeVersion}`;
    const current = newest.get(line);
    if (!current || (current.label ?? 0) < release.label) {
      newest.set(line, release);
    }
  }
  return new Set([...newest.values()].map((release) => release.id));
}
