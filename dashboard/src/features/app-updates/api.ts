import { backend } from "@/lib/api-client";
import type { AppRelease } from "./types";

export const appUpdatesApi = {
  releases: (signal?: AbortSignal) => backend.get<AppRelease[]>("/admin/app-releases", { signal }),
  rollBack: (id: string, idempotencyKey: string) =>
    backend.post<AppRelease>(`/admin/app-releases/${id}/rollback`, {}, { idempotencyKey }),
};
