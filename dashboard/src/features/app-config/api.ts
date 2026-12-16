import { backend } from "@/lib/api-client";
import type { Banner, BannerInput, FeatureFlag, FeatureFlagKey } from "./types";

export const appConfigApi = {
  flags: (signal?: AbortSignal) => backend.get<FeatureFlag[]>("/admin/flags", { signal }),
  setFlag: (key: FeatureFlagKey, enabled: boolean, idempotencyKey: string) =>
    backend.put<FeatureFlag>(`/admin/flags/${key}`, { enabled }, { idempotencyKey }),
  banners: (signal?: AbortSignal) => backend.get<Banner[]>("/admin/banners", { signal }),
  createBanner: (input: BannerInput, idempotencyKey: string) =>
    backend.post<Banner>("/admin/banners", input, { idempotencyKey }),
  updateBanner: (id: string, input: BannerInput, idempotencyKey: string) =>
    backend.put<Banner>(`/admin/banners/${id}`, input, { idempotencyKey }),
  deleteBanner: (id: string, idempotencyKey: string) => backend.delete(`/admin/banners/${id}`, { idempotencyKey }),
};
