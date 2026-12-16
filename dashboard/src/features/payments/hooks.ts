"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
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
  const idempotencyKey = useRef<string | null>(null);
  return useMutation({
    mutationFn: (input: RefundInput) => {
      idempotencyKey.current ??= crypto.randomUUID();
      return paymentsApi.refund(paymentId, input, idempotencyKey.current);
    },
    onSuccess: () => {
      idempotencyKey.current = null;
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: paymentKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["overview"] }),
        queryClient.invalidateQueries({ queryKey: ["balance"] }),
      ]);
    },
  });
}
