import { backend } from "@/lib/api-client";
import type { StatusFilter } from "./status";
import type { Page } from "@/lib/page";
import type { Payment, PaymentDetail, Refund, RefundInput } from "./types";

export const PAGE_SIZE = 12;

export const paymentsApi = {
  list: (status: StatusFilter, page: number, signal?: AbortSignal, size: number = PAGE_SIZE) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (status !== "ALL") {
      query.set("status", status);
    }
    return backend.get<Page<Payment>>(`/merchant/payments?${query}`, { signal });
  },
  get: (id: string, signal?: AbortSignal) => backend.get<PaymentDetail>(`/merchant/payments/${id}`, { signal }),
  refund: (id: string, input: RefundInput, idempotencyKey: string) =>
    backend.post<Refund>(`/merchant/payments/${id}/refunds`, input, { idempotencyKey }),
};
