export type RunStatus = "RUNNING" | "COMPLETED" | "FAILED";
export type RunTrigger = "SCHEDULED" | "MANUAL";
export type ReferenceType = "PAYMENT" | "REFUND" | "PAYOUT" | "JOURNAL";
export type MismatchKind =
  | "MISSING_JOURNAL"
  | "AMOUNT_MISMATCH"
  | "UNEXPECTED_JOURNAL"
  | "ORPHAN_JOURNAL"
  | "UNBALANCED_JOURNAL"
  | "REFUND_TOTAL_MISMATCH"
  | "GATEWAY_MISSING"
  | "GATEWAY_STATUS_MISMATCH"
  | "GATEWAY_AMOUNT_MISMATCH"
  | "GATEWAY_UNCHECKED";

export type CheckCounts = {
  payments: number;
  refunds: number;
  payouts: number;
  journals: number;
  gatewayChecked: number;
  gatewaySkipped: number;
};

export type ReconciliationRun = {
  id: string;
  day: string;
  status: RunStatus;
  trigger: RunTrigger;
  startedAt: string;
  finishedAt?: string;
  checked: CheckCounts;
  mismatchCount: number;
  openMismatches: number;
  error?: string;
};

export type Mismatch = {
  id: string;
  runId: string;
  kind: MismatchKind;
  referenceType: ReferenceType;
  referenceId?: string;
  reference: string;
  expectedPaise?: number;
  actualPaise?: number;
  detail: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
};

export type RunDetail = {
  run: ReconciliationRun;
  mismatches: Mismatch[];
};

export type ReconciliationSummary = {
  openMismatches: number;
  lastRun?: ReconciliationRun;
};
