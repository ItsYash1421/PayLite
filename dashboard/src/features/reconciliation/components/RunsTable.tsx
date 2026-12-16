import { Badge, DataTable, type Column } from "@/components/ui";
import { formatCount, formatDateTime, formatFullDay } from "@/lib/format";
import { RUN_TRIGGER, recordsChecked } from "../labels";
import type { ReconciliationRun } from "../types";
import { RunStatusBadge } from "./RunStatusBadge";

function MismatchCount({ run }: { run: ReconciliationRun }) {
  if (run.status !== "COMPLETED") {
    return <span className="text-[13px] text-fg-muted">—</span>;
  }
  if (run.mismatchCount === 0) {
    return <Badge tone="success">All match</Badge>;
  }
  return (
    <Badge tone={run.openMismatches > 0 ? "danger" : "neutral"}>
      {run.openMismatches > 0 ? `${run.openMismatches} open` : "Resolved"} of {run.mismatchCount}
    </Badge>
  );
}

const columns: Column<ReconciliationRun>[] = [
  {
    header: "Day",
    mobile: "primary",
    cell: (run) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{formatFullDay(run.day)}</p>
        <p className="mt-0.5 truncate text-xs text-fg-muted">
          {RUN_TRIGGER[run.trigger]} · {formatDateTime(run.startedAt)}
        </p>
      </div>
    ),
  },
  {
    header: "Checked",
    width: "12rem",
    cell: (run) => (
      <span className="text-[13px] text-fg-muted">
        {formatCount(recordsChecked(run.checked))} records · {formatCount(run.checked.journals)} journals
      </span>
    ),
  },
  { header: "Mismatches", width: "9rem", cell: (run) => <MismatchCount run={run} /> },
  {
    header: "Status",
    width: "8rem",
    align: "right",
    mobile: "trailing",
    cell: (run) => <RunStatusBadge status={run.status} />,
  },
];

export function RunsTable({ runs }: { runs: ReconciliationRun[] }) {
  return (
    <DataTable rows={runs} columns={columns} rowKey={(run) => run.id} href={(run) => `/admin/reconciliation/${run.id}`} />
  );
}
