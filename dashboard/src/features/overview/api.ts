import { backend } from "@/lib/api-client";
import type { Balance, MerchantOverview, OverviewRange } from "./types";

export const overviewApi = {
  overview: (days: OverviewRange, signal?: AbortSignal) =>
    backend.get<MerchantOverview>(`/merchant/overview?days=${days}`, { signal }),
  balance: (signal?: AbortSignal) => backend.get<Balance>("/merchant/balance", { signal }),
};
