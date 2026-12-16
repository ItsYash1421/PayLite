import { backend } from "@/lib/api-client";
import type { Page } from "@/lib/page";
import type { MerchantFilter, PayoutFilter } from "./filters";
import type { AdminMerchantDetail, AdminMerchantSummary, AdminOverview, AdminPayout, ReviewAction } from "./types";

export const ADMIN_PAGE_SIZE = 12;

function listQuery(status: string, page: number, size: number): string {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (status !== "ALL") {
    query.set("status", status);
  }
  return query.toString();
}

export const adminApi = {
  overview: (signal?: AbortSignal) => backend.get<AdminOverview>("/admin/overview", { signal }),
  merchants: (status: MerchantFilter, page: number, signal?: AbortSignal, size: number = ADMIN_PAGE_SIZE) =>
    backend.get<Page<AdminMerchantSummary>>(`/admin/merchants?${listQuery(status, page, size)}`, { signal }),
  merchant: (id: string, signal?: AbortSignal) => backend.get<AdminMerchantDetail>(`/admin/merchants/${id}`, { signal }),
  review: (id: string, action: ReviewAction, reason: string | undefined, idempotencyKey: string) =>
    backend.post<AdminMerchantDetail>(`/admin/merchants/${id}/${action}`, reason ? { reason } : {}, { idempotencyKey }),
  payouts: (status: PayoutFilter, page: number, signal?: AbortSignal) =>
    backend.get<Page<AdminPayout>>(`/admin/payouts?${listQuery(status, page, ADMIN_PAGE_SIZE)}`, { signal }),
};
