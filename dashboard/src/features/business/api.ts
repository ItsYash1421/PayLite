import { backend } from "@/lib/api-client";
import type { KycInput, MerchantProfile } from "./types";

export const businessApi = {
  profile: (signal?: AbortSignal) => backend.get<MerchantProfile>("/merchant/profile", { signal }),
  submitKyc: (input: KycInput, idempotencyKey: string) =>
    backend.post<MerchantProfile>("/merchant/kyc", input, { idempotencyKey }),
};
