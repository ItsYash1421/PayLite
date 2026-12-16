import { Badge, Button, DataTable, type Column } from "@/components/ui";
import { formatBytes, formatDateTime, plural } from "@/lib/format";
import { PLATFORM_LABELS, STATUS_LOOK } from "../labels";
import type { AppRelease } from "../types";

type ReleasesTableProps = {
  releases: AppRelease[];
  serving: Set<string>;
  onRollBack: (release: AppRelease) => void;
};

export function ReleasesTable({ releases, serving, onRollBack }: ReleasesTableProps) {
  const columns: Column<AppRelease>[] = [
    {
      header: "Update",
      mobile: "primary",
      cell: (release) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {release.label === null ? "Draft" : `Update ${release.label}`}
            {release.mandatory ? <span className="ml-2 text-xs font-normal text-warning">Restart required</span> : null}
          </p>
          <p className="mt-0.5 truncate text-xs text-fg-muted">{release.message}</p>
        </div>
      ),
    },
    {
      header: "App",
      width: "8.5rem",
      cell: (release) => (
        <span className="text-[13px] text-fg-muted">
          {PLATFORM_LABELS[release.platform]} {release.runtimeVersion}
        </span>
      ),
    },
    {
      header: "Size",
      width: "8rem",
      cell: (release) => (
        <span className="text-[13px] text-fg-muted">
          {formatBytes(release.totalBytes)} · {plural(release.fileCount, "file")}
        </span>
      ),
    },
    {
      header: "Published",
      width: "10.5rem",
      cell: (release) => (
        <span className="text-[13px] text-fg-muted">
          {release.publishedAt ? formatDateTime(release.publishedAt) : "Not yet"}
        </span>
      ),
    },
    {
      header: "Status",
      width: "13rem",
      align: "right",
      mobile: "trailing",
      cell: (release) => (
        <div className="flex items-center justify-end gap-2">
          <Badge tone={STATUS_LOOK[release.status].tone}>
            {serving.has(release.id) ? "Serving" : STATUS_LOOK[release.status].label}
          </Badge>
          {release.status === "ACTIVE" ? (
            <Button size="sm" variant="secondary" onClick={() => onRollBack(release)}>
              Roll back
            </Button>
          ) : null}
        </div>
      ),
    },
  ];
  return <DataTable rows={releases} columns={columns} rowKey={(release) => release.id} />;
}
