"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, DetailList, ErrorState, Notice, Skeleton } from "@/components/ui";
import { formatCount, formatDateTime, formatFullDay } from "@/lib/format";
import { MismatchList } from "./components/MismatchList";
import { RunStatusBadge } from "./components/RunStatusBadge";
import { useRun } from "./hooks";
import { RUN_TRIGGER } from "./labels";
import type { RunDetail } from "./types";

function RunBody({ detail }: { detail: RunDetail }) {
  const { run, mismatches } = detail;
  const { checked } = run;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{formatFullDay(run.day)}</h2>
        <RunStatusBadge status={run.status} />
      </div>
      {run.status === "FAILED" && (
        <Notice tone="danger" title="This run stopped before it finished" className="mb-5">
          {run.error ?? "Start a new run for this day once the problem is fixed."}
        </Notice>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card padded={false}>
          <CardHeader
            title="Mismatches"
            subtitle={
              mismatches.length === 0
                ? "Nothing to look at"
                : `${run.openMismatches} open of ${run.mismatchCount} · add a note to each once it is explained`
            }
            className="mb-0 border-b border-line px-5 py-4"
          />
          <MismatchList mismatches={mismatches} />
        </Card>
        <Card className="px-6">
          <CardHeader title="Run" className="mb-1" />
          <DetailList
            items={[
              ["Started by", RUN_TRIGGER[run.trigger]],
              ["Started", formatDateTime(run.startedAt)],
              ["Finished", run.finishedAt && formatDateTime(run.finishedAt)],
              ["Payments", formatCount(checked.payments)],
              ["Refunds", formatCount(checked.refunds)],
              ["Payouts", formatCount(checked.payouts)],
              ["Journals", formatCount(checked.journals)],
              ["Checked at gateway", formatCount(checked.gatewayChecked)],
              ["Gateway skipped", formatCount(checked.gatewaySkipped)],
            ]}
          />
        </Card>
      </div>
    </>
  );
}

export function RunDetailScreen({ id }: { id: string }) {
  const run = useRun(id);
  return (
    <>
      <Link
        href="/admin/reconciliation"
        className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-fg-muted hover:text-fg"
      >
        <ChevronLeft className="size-4" />
        Reconciliation
      </Link>
      {run.isPending ? (
        <Skeleton className="h-96" />
      ) : run.isError ? (
        <Card>
          <ErrorState error={run.error} onRetry={() => run.refetch()} />
        </Card>
      ) : (
        <RunBody detail={run.data} />
      )}
    </>
  );
}
