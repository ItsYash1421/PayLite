"use client";

import { KeyRound, Pencil, Send } from "lucide-react";
import { Badge, Button, Switch, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { useSendTest, useUpdateEndpoint } from "../hooks";
import { EVENT_LABELS } from "../labels";
import type { WebhookEndpoint } from "../types";

type EndpointRowProps = {
  endpoint: WebhookEndpoint;
  canManage: boolean;
  onEdit: () => void;
  onRollSecret: () => void;
};

export function EndpointRow({ endpoint, canManage, onEdit, onRollSecret }: EndpointRowProps) {
  const update = useUpdateEndpoint();
  const sendTest = useSendTest();
  const toast = useToast();

  function setEnabled(enabled: boolean) {
    update.mutate(
      { id: endpoint.id, input: { url: endpoint.url, eventTypes: endpoint.eventTypes, enabled } },
      {
        onSuccess: () => toast.show({ tone: "success", title: enabled ? "Endpoint turned on" : "Endpoint paused" }),
        onError: (error) => toast.show({ tone: "error", title: "Could not change the endpoint", description: errorMessage(error) }),
      },
    );
  }

  function test() {
    sendTest.mutate(endpoint.id, {
      onSuccess: () =>
        toast.show({ tone: "success", title: "Test event queued", description: "It shows up in deliveries below." }),
      onError: (error) => toast.show({ tone: "error", title: "Could not send a test", description: errorMessage(error) }),
    });
  }

  return (
    <li className="flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-mono text-[13px] font-medium">{endpoint.url}</p>
          {!endpoint.enabled && <Badge tone="neutral">Paused</Badge>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {endpoint.eventTypes.map((type) => (
            <Badge key={type} tone="info">
              {EVENT_LABELS[type]}
            </Badge>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-muted">
          Secret {endpoint.secretHint} · added {formatDateTime(endpoint.createdAt)}
        </p>
      </div>
      {canManage && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={<Send className="size-4" />} loading={sendTest.isPending} disabled={!endpoint.enabled} onClick={test}>
            Send test
          </Button>
          <Button variant="ghost" size="sm" icon={<Pencil className="size-4" />} onClick={onEdit}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" icon={<KeyRound className="size-4" />} onClick={onRollSecret}>
            Roll secret
          </Button>
          <Switch
            checked={endpoint.enabled}
            onChange={setEnabled}
            disabled={update.isPending}
            label={endpoint.enabled ? "Pause endpoint" : "Turn endpoint on"}
          />
        </div>
      )}
    </li>
  );
}
