"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { settlementsApi } from "./api";

const PROCESSING_POLL_MS = 5_000;

export function usePayouts(page: number) {
  return useQuery({
    queryKey: ["payouts", page],
    queryFn: ({ signal }) => settlementsApi.payouts(page, signal),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.items.some((payout) => payout.status === "PROCESSING") ? PROCESSING_POLL_MS : false,
  });
}

export function useWithdraw() {
  const queryClient = useQueryClient();
  return useIdempotentMutation((amountPaise: number, key: string) => settlementsApi.withdraw(amountPaise, key), {
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["payouts"] }),
        queryClient.invalidateQueries({ queryKey: ["balance"] }),
      ]),
  });
}
