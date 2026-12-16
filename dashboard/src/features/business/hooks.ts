"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { businessApi } from "./api";
import type { KycInput } from "./types";

export const profileQueryKey = ["merchant-profile"] as const;

export function useMerchantProfile() {
  return useQuery({
    queryKey: profileQueryKey,
    queryFn: ({ signal }) => businessApi.profile(signal),
    staleTime: 30_000,
  });
}

export function useSubmitKyc() {
  const queryClient = useQueryClient();
  return useIdempotentMutation((input: KycInput, key: string) => businessApi.submitKyc(input, key), {
    onSuccess: (profile) => queryClient.setQueryData(profileQueryKey, profile),
  });
}
