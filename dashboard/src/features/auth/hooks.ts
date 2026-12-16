"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authApi } from "./api";
import { homeFor, type AcceptInviteInput, type LoginInput, type SignupInput } from "./types";

export const meQueryKey = ["auth", "me"] as const;

export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: ({ signal }) => authApi.me(signal),
    staleTime: 5 * 60_000,
  });
}

function useStartSession(next: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return ({ user }: { user: Awaited<ReturnType<typeof authApi.me>> }) => {
    queryClient.clear();
    queryClient.setQueryData(meQueryKey, user);
    router.replace(next === "/" ? homeFor(user.role) : next);
    router.refresh();
  };
}

export function useLogin(next: string) {
  const onSuccess = useStartSession(next);
  return useMutation({ mutationFn: (input: LoginInput) => authApi.login(input), onSuccess });
}

export function useSignup() {
  const onSuccess = useStartSession("/");
  return useMutation({ mutationFn: (input: SignupInput) => authApi.signup(input), onSuccess });
}

export function useInvitePreview(token: string) {
  return useQuery({ queryKey: ["invite", token], queryFn: () => authApi.invite(token), retry: false });
}

export function useAcceptInvite(token: string) {
  const onSuccess = useStartSession("/");
  return useMutation({ mutationFn: (input: AcceptInviteInput) => authApi.acceptInvite(token, input), onSuccess });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    },
  });
}

export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
