"use client";

import { Plus, Webhook } from "lucide-react";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, QueryView, SkeletonRows } from "@/components/ui";
import { plural } from "@/lib/format";
import { useEndpoints } from "../hooks";
import { MAX_ENDPOINTS } from "../labels";
import type { WebhookEndpoint } from "../types";
import { EndpointRow } from "./EndpointRow";
import { EndpointSheet } from "./EndpointSheet";
import { RollSecretSheet } from "./RollSecretSheet";

type Editing = { mode: "add" } | { mode: "edit"; endpoint: WebhookEndpoint } | { mode: "secret"; endpoint: WebhookEndpoint };

export function EndpointsCard({ canManage }: { canManage: boolean }) {
  const endpoints = useEndpoints();
  const [editing, setEditing] = useState<Editing | null>(null);
  const count = endpoints.data?.length ?? 0;
  const full = count >= MAX_ENDPOINTS;
  const close = () => setEditing(null);

  return (
    <Card padded={false} role="region" aria-label="Webhook endpoints">
      <CardHeader
        title="Endpoints"
        subtitle={
          endpoints.data
            ? `${plural(count, "endpoint")} of ${MAX_ENDPOINTS} · signed with HMAC-SHA256`
            : "Where GenzPay sends your events"
        }
        className="mb-0 border-b border-line px-5 py-4"
        action={
          canManage && (
            <Button size="sm" icon={<Plus className="size-4" />} disabled={full || !endpoints.data} onClick={() => setEditing({ mode: "add" })}>
              Add endpoint
            </Button>
          )
        }
      />
      <QueryView
        query={endpoints}
        loading={<SkeletonRows count={2} />}
        isEmpty={(items) => items.length === 0}
        empty={
          <EmptyState
            icon={<Webhook className="size-5" />}
            title="No endpoints yet"
            description="Add a URL on your server and GenzPay will tell it about payments, refunds and payouts as they happen."
            action={
              canManage && (
                <Button size="sm" onClick={() => setEditing({ mode: "add" })}>
                  Add your first endpoint
                </Button>
              )
            }
          />
        }
      >
        {(items) => (
          <ul>
            {items.map((endpoint) => (
              <EndpointRow
                key={endpoint.id}
                endpoint={endpoint}
                canManage={canManage}
                onEdit={() => setEditing({ mode: "edit", endpoint })}
                onRollSecret={() => setEditing({ mode: "secret", endpoint })}
              />
            ))}
          </ul>
        )}
      </QueryView>
      {editing?.mode === "add" && <EndpointSheet open onClose={close} />}
      {editing?.mode === "edit" && <EndpointSheet open onClose={close} endpoint={editing.endpoint} />}
      {editing?.mode === "secret" && <RollSecretSheet open onClose={close} endpoint={editing.endpoint} />}
    </Card>
  );
}
