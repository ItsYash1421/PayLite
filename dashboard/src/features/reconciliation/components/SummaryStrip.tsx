"use client";

import { StatStrip, StatTile } from "@/components/ui";
import { formatCount, formatFullDay, formatRelative } from "@/lib/format";
import { useReconciliationSummary } from "../hooks";
import { RUN_STATUS, recordsChecked } from "../labels";

export function SummaryStrip() {
  const summary = useReconciliationSummary();
  const loading = summary.isPending;
  const failed = summary.isError;
  const last = summary.data?.lastRun;
  const unavailable = failed ? "—" : "No runs yet";

  return (
    <StatStrip>
      <StatTile
        label="Open mismatches"
        loading={loading}
        value={failed ? "—" : formatCount(summary.data?.openMismatches ?? 0)}
        hint={summary.data?.openMismatches ? "Need a look and a note" : "Ledger, records and gateway agree"}
      />
      <StatTile
        label="Last run"
        loading={loading}
        value={last ? formatFullDay(last.day) : unavailable}
        hint={last && `${RUN_STATUS[last.status].label} ${formatRelative(last.startedAt)}`}
      />
      <StatTile
        label="Records checked"
        loading={loading}
        value={last ? formatCount(recordsChecked(last.checked)) : unavailable}
        hint={last && `${formatCount(last.checked.journals)} journals matched against them`}
      />
      <StatTile
        label="Checked at the gateway"
        loading={loading}
        value={last ? formatCount(last.checked.gatewayChecked) : unavailable}
        hint={last && (last.checked.gatewaySkipped ? `${formatCount(last.checked.gatewaySkipped)} from another gateway skipped` : "Every settled top-up")}
      />
    </StatStrip>
  );
}
