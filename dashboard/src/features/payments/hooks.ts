"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { paymentsApi } from "./api";
import type { StatusFilter } from "./status";
import type { RefundInput } from "./types";

export const paymentKeys = {
  all: ["payments"] as const,
  list: (status: StatusFilter, page: number, size?: number) => ["payments", "list", status, page, size] as const,
  detail: (id: string) => ["payments", "detail", id] as const,
};

export function usePayments(status: StatusFilter, page: number, size?: number) {
  return useQuery({
    queryKey: paymentKeys.list(status, page, size),
    queryFn: ({ signal }) => paymentsApi.list(status, page, signal, size),
    placeholderData: keepPreviousData,
  });
}

export function usePayment(id: string) {
  return useQuery({
    queryKey: paymentKeys.detail(id),
    queryFn: ({ signal }) => paymentsApi.get(id, signal),
  });
}

export function useRefund(paymentId: string) {
  const queryClient = useQueryClient();
  return useIdempotentMutation(
    (input: RefundInput, idempotencyKey: string) => paymentsApi.refund(paymentId, input, idempotencyKey),
    {
      onSuccess: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: paymentKeys.all }),
          queryClient.invalidateQueries({ queryKey: ["overview"] }),
          queryClient.invalidateQueries({ queryKey: ["balance"] }),
        ]),
    },
  );
}
