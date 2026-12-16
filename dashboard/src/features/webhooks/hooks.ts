"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIdempotentMutation } from "@/lib/use-idempotent-mutation";
import { webhooksApi } from "./api";
import { isWaiting, type DeliveryFilter } from "./labels";
import type { EndpointInput } from "./types";

const IN_FLIGHT_POLL_MS = 3_000;

export const webhookKeys = {
  endpoints: ["webhook-endpoints"] as const,
  deliveries: ["webhook-deliveries"] as const,
  delivery: ["webhook-delivery"] as const,
};

function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(Object.values(webhookKeys).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

export function useEndpoints() {
  return useQuery({ queryKey: webhookKeys.endpoints, queryFn: ({ signal }) => webhooksApi.endpoints(signal) });
}

export function useDeliveries(status: DeliveryFilter, page: number) {
  return useQuery({
    queryKey: [...webhookKeys.deliveries, status, page],
    queryFn: ({ signal }) => webhooksApi.deliveries(status, page, signal),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.items.some((delivery) => isWaiting(delivery.status)) ? IN_FLIGHT_POLL_MS : false,
  });
}

export function useDelivery(id: string | null) {
  return useQuery({
    queryKey: [...webhookKeys.delivery, id],
    queryFn: ({ signal }) => webhooksApi.delivery(id ?? "", signal),
    enabled: id !== null,
    refetchInterval: (query) =>
      query.state.data && isWaiting(query.state.data.delivery.status) ? IN_FLIGHT_POLL_MS : false,
  });
}

export function useCreateEndpoint() {
  const refresh = useRefresh();
  return useIdempotentMutation((input: EndpointInput, key: string) => webhooksApi.create(input, key), {
    onSuccess: refresh,
  });
}

export function useUpdateEndpoint() {
  const refresh = useRefresh();
  return useIdempotentMutation(
    ({ id, input }: { id: string; input: EndpointInput }, key: string) => webhooksApi.update(id, input, key),
    { onSuccess: refresh },
  );
}

export function useRollSecret() {
  const refresh = useRefresh();
  return useIdempotentMutation((id: string, key: string) => webhooksApi.rollSecret(id, key), { onSuccess: refresh });
}

export function useSendTest() {
  const refresh = useRefresh();
  return useIdempotentMutation((id: string, key: string) => webhooksApi.sendTest(id, key), { onSuccess: refresh });
}

export function useRetryDelivery() {
  const refresh = useRefresh();
  return useIdempotentMutation((id: string, key: string) => webhooksApi.retry(id, key), { onSuccess: refresh });
}
