import { describe, expect, it } from "vitest";
import { formatBytes } from "@/lib/format";
import { releaseName, servingReleaseIds } from "./labels";
import type { AppRelease } from "./types";

function release(id: string, overrides: Partial<AppRelease>): AppRelease {
  return {
    id,
    platform: "ANDROID",
    runtimeVersion: "1.0",
    label: 1,
    status: "ACTIVE",
    message: "Fixes",
    mandatory: false,
    entryPath: "index.android.bundle",
    fileCount: 3,
    totalBytes: 2048,
    missingFiles: [],
    createdAt: "2026-12-16T10:00:00Z",
    publishedAt: "2026-12-16T10:00:00Z",
    rolledBackAt: null,
    ...overrides,
  };
}

describe("app update labels", () => {
  it("marks the newest live release of each platform and app version as serving", () => {
    const releases = [
      release("a1", { label: 1 }),
      release("a2", { label: 2 }),
      release("a3", { label: 3, status: "ROLLED_BACK" }),
      release("i1", { platform: "IOS", label: 1 }),
      release("old", { runtimeVersion: "0.9", label: 5 }),
      release("draft", { label: null, status: "DRAFT" }),
    ];
    expect([...servingReleaseIds(releases)].sort()).toEqual(["a2", "i1", "old"]);
  });

  it("names releases and sizes for people", () => {
    expect(releaseName(release("a", { label: 4 }))).toBe("Android 1.0 · update 4");
    expect(releaseName(release("d", { label: null, platform: "IOS" }))).toBe("iOS 1.0 · draft");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(3.5 * 1024 * 1024)).toBe("3.5 MB");
  });
});
