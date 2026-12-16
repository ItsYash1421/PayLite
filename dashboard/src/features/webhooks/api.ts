import { backend } from "@/lib/api-client";
import type { Page } from "@/lib/page";
import type { DeliveryFilter } from "./labels";
import type { DeliveryDetail, EndpointInput, EndpointWithSecret, WebhookDelivery, WebhookEndpoint } from "./types";

export const DELIVERY_PAGE_SIZE = 15;

const BASE = "/merchant/webhooks";

function deliveriesQuery(status: DeliveryFilter, page: number): string {
  const query = new URLSearchParams({ page: String(page), size: String(DELIVERY_PAGE_SIZE) });
  if (status !== "ALL") {
    query.set("status", status);
  }
  return query.toString();
}

export const webhooksApi = {
  endpoints: (signal?: AbortSignal) => backend.get<WebhookEndpoint[]>(`${BASE}/endpoints`, { signal }),
  create: (input: EndpointInput, idempotencyKey: string) =>
    backend.post<EndpointWithSecret>(`${BASE}/endpoints`, input, { idempotencyKey }),
  update: (id: string, input: EndpointInput, idempotencyKey: string) =>
    backend.put<WebhookEndpoint>(`${BASE}/endpoints/${id}`, input, { idempotencyKey }),
  rollSecret: (id: string, idempotencyKey: string) =>
    backend.post<EndpointWithSecret>(`${BASE}/endpoints/${id}/secret`, {}, { idempotencyKey }),
  sendTest: (id: string, idempotencyKey: string) =>
    backend.post<WebhookDelivery>(`${BASE}/endpoints/${id}/test`, {}, { idempotencyKey }),
  deliveries: (status: DeliveryFilter, page: number, signal?: AbortSignal) =>
    backend.get<Page<WebhookDelivery>>(`${BASE}/deliveries?${deliveriesQuery(status, page)}`, { signal }),
  delivery: (id: string, signal?: AbortSignal) => backend.get<DeliveryDetail>(`${BASE}/deliveries/${id}`, { signal }),
  retry: (id: string, idempotencyKey: string) =>
    backend.post<WebhookDelivery>(`${BASE}/deliveries/${id}/retry`, {}, { idempotencyKey }),
};
