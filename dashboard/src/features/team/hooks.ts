"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { teamApi } from "./api";

const teamKey = ["team"] as const;

export function useTeam() {
  return useQuery({ queryKey: teamKey, queryFn: ({ signal }) => teamApi.team(signal) });
}

function useTeamMutation<TInput, TResult>(send: (input: TInput, key: string) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useIdempotentMutation(send, { onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKey }) });
}

export function useInvite() {
  return useTeamMutation((email: string, key: string) => teamApi.invite(email, key));
}

export function useRevokeInvite() {
  return useTeamMutation((inviteId: string, key: string) => teamApi.revoke(inviteId, key));
}
