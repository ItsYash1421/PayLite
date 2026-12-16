"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { appUpdatesApi } from "./api";
import type { AppRelease } from "./types";

export const appUpdateKeys = { releases: ["admin", "app-releases"] as const };

export function useAppReleases() {
  return useQuery({ queryKey: appUpdateKeys.releases, queryFn: ({ signal }) => appUpdatesApi.releases(signal) });
}

export function useRollBackRelease() {
  const queryClient = useQueryClient();
  return useIdempotentMutation((id: string, idempotencyKey: string) => appUpdatesApi.rollBack(id, idempotencyKey), {
    onSuccess: (release) =>
      queryClient.setQueryData<AppRelease[]>(appUpdateKeys.releases, (current) =>
        current?.map((item) => (item.id === release.id ? release : item)),
      ),
  });
}
