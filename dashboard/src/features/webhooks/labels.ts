import type { BadgeTone } from "@/components/ui";
import { filterParser } from "@/lib/use-list-params";
import type { DeliveryStatus, SubscribableEvent, WebhookAttempt, WebhookDelivery, WebhookEventType } from "./types";

export const EVENT_OPTIONS: { value: SubscribableEvent; label: string; description: string }[] = [
  { value: "payment.succeeded", label: "Payment succeeded", description: "A customer paid you from their wallet" },
  { value: "payment.failed", label: "Payment failed", description: "A payment to you did not go through" },
  { value: "refund.created", label: "Refund created", description: "You refunded part or all of a payment" },
  { value: "payout.created", label: "Payout created", description: "A withdrawal to your bank started" },
  { value: "payout.paid", label: "Payout paid", description: "Your bank confirmed a withdrawal" },
];

export const EVENT_LABELS: Record<WebhookEventType, string> = {
  ...Object.fromEntries(EVENT_OPTIONS.map((option) => [option.value, option.label])),
  "webhook.test": "Test event",
} as Record<WebhookEventType, string>;

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Queued", tone: "accent" },
  RETRYING: { label: "Retrying", tone: "warning" },
  SUCCEEDED: { label: "Delivered", tone: "success" },
  DEAD: { label: "Failed", tone: "danger" },
};

export type DeliveryFilter = DeliveryStatus | "ALL";

export const DELIVERY_FILTERS: { value: DeliveryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "SUCCEEDED", label: "Delivered" },
  { value: "RETRYING", label: "Retrying" },
  { value: "DEAD", label: "Failed" },
];

export const parseDeliveryFilter = filterParser<DeliveryFilter>(DELIVERY_FILTERS, "ALL");

export const MAX_ENDPOINTS = 5;

export function isWaiting(status: DeliveryStatus): boolean {
  return status === "PENDING" || status === "RETRYING";
}

export function responseLabel(result: Pick<WebhookDelivery, "lastStatusCode" | "lastError">): string {
  if (result.lastStatusCode !== undefined) {
    return `HTTP ${result.lastStatusCode}`;
  }
  return result.lastError ?? "Not sent yet";
}

export function attemptLabel(attempt: WebhookAttempt): string {
  return attempt.statusCode !== undefined ? `HTTP ${attempt.statusCode}` : (attempt.error ?? "No answer");
}

export function attemptSucceeded(attempt: WebhookAttempt): boolean {
  return attempt.statusCode !== undefined && attempt.statusCode >= 200 && attempt.statusCode < 300;
}

export function prettyPayload(payload: string): string {
  try {
    return JSON.stringify(JSON.parse(payload), null, 2);
  } catch {
    return payload;
  }
}

export function urlProblem(url: string): string | undefined {
  const trimmed = url.trim();
  if (trimmed === "") {
    return undefined;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? undefined : "Use an https URL";
  } catch {
    return "Enter a full URL like https://example.com/webhooks";
  }
}
