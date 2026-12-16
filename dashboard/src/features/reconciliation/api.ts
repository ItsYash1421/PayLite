import { backend } from "@/lib/api-client";
import type { Page } from "@/lib/page";
import type { Mismatch, ReconciliationRun, ReconciliationSummary, RunDetail } from "./types";

export const RUN_PAGE_SIZE = 12;

const BASE = "/admin/reconciliation";

export const reconciliationApi = {
  summary: (signal?: AbortSignal) => backend.get<ReconciliationSummary>(`${BASE}/summary`, { signal }),
  runs: (page: number, signal?: AbortSignal) =>
    backend.get<Page<ReconciliationRun>>(`${BASE}/runs?page=${page}&size=${RUN_PAGE_SIZE}`, { signal }),
  run: (id: string, signal?: AbortSignal) => backend.get<RunDetail>(`${BASE}/runs/${id}`, { signal }),
  start: (day: string, idempotencyKey: string) => backend.post<RunDetail>(`${BASE}/runs`, { day }, { idempotencyKey }),
  resolve: (id: string, note: string, idempotencyKey: string) =>
    backend.post<Mismatch>(`${BASE}/mismatches/${id}/resolve`, { note }, { idempotencyKey }),
};
