"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { reconciliationApi } from "./api";

const ROOT = ["reconciliation"] as const;

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ROOT });
}

export function useReconciliationSummary() {
  return useQuery({ queryKey: [...ROOT, "summary"], queryFn: ({ signal }) => reconciliationApi.summary(signal) });
}

export function useRuns(page: number) {
  return useQuery({
    queryKey: [...ROOT, "runs", page],
    queryFn: ({ signal }) => reconciliationApi.runs(page, signal),
    placeholderData: keepPreviousData,
  });
}

export function useRun(id: string) {
  return useQuery({ queryKey: [...ROOT, "run", id], queryFn: ({ signal }) => reconciliationApi.run(id, signal) });
}

export function useStartRun() {
  const refresh = useRefresh();
  return useIdempotentMutation((day: string, key: string) => reconciliationApi.start(day, key), { onSuccess: refresh });
}

export function useResolveMismatch() {
  const refresh = useRefresh();
  return useIdempotentMutation(
    ({ id, note }: { id: string; note: string }, key: string) => reconciliationApi.resolve(id, note, key),
    { onSuccess: refresh },
  );
}
