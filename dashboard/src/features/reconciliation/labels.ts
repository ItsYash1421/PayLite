import type { BadgeTone } from "@/components/ui";
import type { CheckCounts, Mismatch, MismatchKind, RunStatus, RunTrigger } from "./types";

export const RUN_STATUS: Record<RunStatus, { label: string; tone: BadgeTone }> = {
  RUNNING: { label: "Running", tone: "accent" },
  COMPLETED: { label: "Completed", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
};

export const RUN_TRIGGER: Record<RunTrigger, string> = {
  SCHEDULED: "Nightly",
  MANUAL: "Run by hand",
};

export const MISMATCH_KIND: Record<MismatchKind, string> = {
  MISSING_JOURNAL: "No ledger entry",
  AMOUNT_MISMATCH: "Ledger amount differs",
  UNEXPECTED_JOURNAL: "Ledger entry for a failed record",
  ORPHAN_JOURNAL: "Ledger entry with no record",
  UNBALANCED_JOURNAL: "Journal does not sum to zero",
  REFUND_TOTAL_MISMATCH: "Refund total differs",
  GATEWAY_MISSING: "Not found at the gateway",
  GATEWAY_STATUS_MISMATCH: "Gateway status differs",
  GATEWAY_AMOUNT_MISMATCH: "Gateway amount differs",
  GATEWAY_UNCHECKED: "Gateway could not be reached",
};

export function recordsChecked(counts: CheckCounts): number {
  return counts.payments + counts.refunds + counts.payouts;
}

export function isOpen(mismatch: Mismatch): boolean {
  return mismatch.resolvedAt === undefined;
}

export function openFirst(mismatches: Mismatch[]): Mismatch[] {
  return [...mismatches].sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)));
}
