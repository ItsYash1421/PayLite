export type SubscribableEvent = "payment.succeeded" | "payment.failed" | "refund.created" | "payout.created" | "payout.paid";
export type WebhookEventType = SubscribableEvent | "webhook.test";
export type DeliveryStatus = "PENDING" | "RETRYING" | "SUCCEEDED" | "DEAD";

export type WebhookEndpoint = {
  id: string;
  url: string;
  eventTypes: SubscribableEvent[];
  enabled: boolean;
  secretHint: string;
  createdAt: string;
};

export type EndpointWithSecret = {
  endpoint: WebhookEndpoint;
  secret: string;
};

export type EndpointInput = {
  url: string;
  eventTypes: SubscribableEvent[];
  enabled?: boolean;
};

export type WebhookDelivery = {
  id: string;
  eventId: string;
  eventType: WebhookEventType;
  endpointId: string;
  endpointUrl?: string;
  status: DeliveryStatus;
  attempts: number;
  lastStatusCode?: number;
  lastError?: string;
  nextAttemptAt?: string;
  deliveredAt?: string;
  createdAt: string;
};

export type WebhookAttempt = {
  attempt: number;
  attemptedAt: string;
  statusCode?: number;
  error?: string;
  durationMs: number;
  responseBody?: string;
};

export type DeliveryDetail = {
  delivery: WebhookDelivery;
  payload: string;
  attempts: WebhookAttempt[];
};
