import { backend } from "@/lib/api-client";
import type { Page } from "@/lib/page";
import type { Payout } from "./types";

export const PAYOUT_PAGE_SIZE = 10;

export const settlementsApi = {
  payouts: (page: number, signal?: AbortSignal) =>
    backend.get<Page<Payout>>(`/merchant/payouts?page=${page}&size=${PAYOUT_PAGE_SIZE}`, { signal }),
  withdraw: (amountPaise: number, idempotencyKey: string) =>
    backend.post<Payout>("/merchant/payouts", { amountPaise }, { idempotencyKey }),
};
