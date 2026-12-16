"use client";

import { RotateCw } from "lucide-react";
import { Button, CopyButton, DetailList, QueryView, Sheet, SkeletonRows, useToast } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { cn } from "@/lib/cn";
import { formatDateTime, formatRelative } from "@/lib/format";
import { useDelivery, useRetryDelivery } from "../hooks";
import { EVENT_LABELS, attemptLabel, attemptSucceeded, prettyPayload } from "../labels";
import type { DeliveryDetail, WebhookAttempt } from "../types";
import { DeliveryStatusBadge } from "./DeliveryStatusBadge";

type DeliverySheetProps = {
  deliveryId: string;
  canRetry: boolean;
  onClose: () => void;
};

function AttemptRow({ attempt }: { attempt: WebhookAttempt }) {
  const ok = attemptSucceeded(attempt);
  return (
    <li className="flex items-start justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] font-medium">
          Attempt {attempt.attempt} · <span className={cn(ok ? "text-success" : "text-danger")}>{attemptLabel(attempt)}</span>
        </p>
        {attempt.responseBody && (
          <p className="mt-0.5 truncate font-mono text-xs text-fg-muted">{attempt.responseBody}</p>
        )}
      </div>
      <p className="shrink-0 text-right text-xs text-fg-muted">
        {formatDateTime(attempt.attemptedAt)}
        <br />
        {attempt.durationMs} ms
      </p>
    </li>
  );
}

function DeliveryBody({ detail }: { detail: DeliveryDetail }) {
  const { delivery } = detail;
  const payload = prettyPayload(detail.payload);
  return (
    <div className="flex flex-col gap-5">
      <DetailList
        items={[
          ["Status", <DeliveryStatusBadge key="status" status={delivery.status} />],
          ["Event", EVENT_LABELS[delivery.eventType]],
          ["Endpoint", <span key="url" className="font-mono text-xs break-all">{delivery.endpointUrl}</span>],
          ["Event ID", <span key="event" className="font-mono text-xs break-all">{delivery.eventId}</span>],
          ["Created", formatDateTime(delivery.createdAt)],
          ["Delivered", delivery.deliveredAt ? formatDateTime(delivery.deliveredAt) : undefined],
          ["Next try", delivery.nextAttemptAt ? formatRelative(delivery.nextAttemptAt) : undefined],
        ]}
      />
      <section>
        <h3 className="text-[13px] font-semibold">Attempts</h3>
        {detail.attempts.length === 0 ? (
          <p className="mt-2 text-xs text-fg-muted">Not sent yet. GenzPay picks it up within a few seconds.</p>
        ) : (
          <ul className="divide-y divide-line">
            {detail.attempts.map((attempt) => (
              <AttemptRow key={attempt.attempt} attempt={attempt} />
            ))}
          </ul>
        )}
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold">Payload</h3>
          <CopyButton value={detail.payload} label="Copy JSON" />
        </div>
        <pre className="max-h-72 overflow-auto rounded-control border border-line bg-surface-2 p-3.5 font-mono text-xs leading-5 break-all whitespace-pre-wrap">
          {payload}
        </pre>
      </section>
    </div>
  );
}

export function DeliverySheet({ deliveryId, canRetry, onClose }: DeliverySheetProps) {
  const detail = useDelivery(deliveryId);
  const retry = useRetryDelivery();
  const toast = useToast();
  const status = detail.data?.delivery.status;
  const retryable = canRetry && status !== undefined && status !== "PENDING";

  function close() {
    retry.reset();
    onClose();
  }

  function send() {
    retry.mutate(deliveryId, {
      onSuccess: () => toast.show({ tone: "success", title: "Sending it again now" }),
    });
  }

  return (
    <Sheet
      open
      onClose={close}
      title="Webhook delivery"
      description="What GenzPay sent and what your server answered."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Close
          </Button>
          {retryable && (
            <Button icon={<RotateCw className="size-4" />} loading={retry.isPending} onClick={send}>
              Send again
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <QueryView query={detail} loading={<SkeletonRows count={5} />}>
          {(data) => <DeliveryBody detail={data} />}
        </QueryView>
        <FormError error={retry.error} />
      </div>
    </Sheet>
  );
}
