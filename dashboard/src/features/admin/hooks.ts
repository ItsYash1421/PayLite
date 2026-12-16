"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { adminApi } from "./api";
import type { MerchantFilter, PayoutFilter } from "./filters";
import type { ReviewAction } from "./types";

export const adminKeys = {
  all: ["admin"] as const,
  overview: ["admin", "overview"] as const,
  merchants: (status: MerchantFilter, page: number, size?: number) => ["admin", "merchants", status, page, size] as const,
  merchant: (id: string) => ["admin", "merchant", id] as const,
  payouts: (status: PayoutFilter, page: number) => ["admin", "payouts", status, page] as const,
};

export function useAdminOverview() {
  return useQuery({ queryKey: adminKeys.overview, queryFn: ({ signal }) => adminApi.overview(signal) });
}

export function useAdminMerchants(status: MerchantFilter, page: number, size?: number) {
  return useQuery({
    queryKey: adminKeys.merchants(status, page, size),
    queryFn: ({ signal }) => adminApi.merchants(status, page, signal, size),
    placeholderData: keepPreviousData,
  });
}

export function useAdminMerchant(id: string) {
  return useQuery({ queryKey: adminKeys.merchant(id), queryFn: ({ signal }) => adminApi.merchant(id, signal) });
}

export function useReview(id: string) {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    ({ action, reason }: { action: ReviewAction; reason?: string }, key: string) =>
      adminApi.review(id, action, reason, key),
    {
      onSuccess: (detail) => {
        queryClient.setQueryData(adminKeys.merchant(id), detail);
        return queryClient.invalidateQueries({ queryKey: adminKeys.all });
      },
    },
  );
}

export function useAdminPayouts(status: PayoutFilter, page: number) {
  return useQuery({
    queryKey: adminKeys.payouts(status, page),
    queryFn: ({ signal }) => adminApi.payouts(status, page, signal),
    placeholderData: keepPreviousData,
  });
}
