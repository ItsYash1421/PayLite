"use client";

import { useState, type FormEvent } from "react";
import { Button, Checkbox, Input, Sheet, useToast } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { useCreateEndpoint, useUpdateEndpoint } from "../hooks";
import { EVENT_OPTIONS, urlProblem } from "../labels";
import type { SubscribableEvent, WebhookEndpoint } from "../types";
import { SecretPanel } from "./SecretPanel";

type EndpointSheetProps = {
  open: boolean;
  onClose: () => void;
  endpoint?: WebhookEndpoint;
};

const ALL_EVENTS = EVENT_OPTIONS.map((option) => option.value);

export function EndpointSheet({ open, onClose, endpoint }: EndpointSheetProps) {
  const [url, setUrl] = useState(endpoint?.url ?? "");
  const [events, setEvents] = useState<SubscribableEvent[]>(endpoint?.eventTypes ?? ALL_EVENTS);
  const create = useCreateEndpoint();
  const update = useUpdateEndpoint();
  const toast = useToast();
  const saving = endpoint ? update : create;
  const problem = urlProblem(url);
  const valid = url.trim() !== "" && !problem && events.length > 0;

  function close() {
    create.reset();
    update.reset();
    onClose();
  }

  function toggle(event: SubscribableEvent, checked: boolean) {
    setEvents((current) =>
      ALL_EVENTS.filter((value) => (value === event ? checked : current.includes(value))),
    );
  }

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!valid) {
      return;
    }
    const input = { url: url.trim(), eventTypes: events };
    if (endpoint) {
      update.mutate(
        { id: endpoint.id, input: { ...input, enabled: endpoint.enabled } },
        {
          onSuccess: () => {
            toast.show({ tone: "success", title: "Endpoint saved" });
            close();
          },
        },
      );
      return;
    }
    create.mutate(input);
  }

  if (create.data) {
    return (
      <Sheet
        open={open}
        onClose={close}
        title="Endpoint added"
        description={`GenzPay will send ${create.data.endpoint.eventTypes.length} kinds of event to ${create.data.endpoint.url}.`}
        footer={<Button onClick={close}>Done</Button>}
      >
        <SecretPanel secret={create.data.secret} />
      </Sheet>
    );
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={endpoint ? "Edit endpoint" : "Add an endpoint"}
      description="GenzPay sends a signed POST to this URL each time one of the chosen events happens."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="endpoint-form" loading={saving.isPending} disabled={!valid}>
            {endpoint ? "Save changes" : "Add endpoint"}
          </Button>
        </>
      }
    >
      <form id="endpoint-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label="Endpoint URL"
          type="url"
          placeholder="https://shop.example.com/webhooks/genzpay"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          error={problem}
          autoFocus
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[13px] font-medium">Events to send</legend>
          {EVENT_OPTIONS.map((option) => (
            <Checkbox
              key={option.value}
              checked={events.includes(option.value)}
              onChange={(checked) => toggle(option.value, checked)}
              label={option.label}
              description={option.description}
            />
          ))}
          {events.length === 0 && <p className="text-xs text-danger">Pick at least one event</p>}
        </fieldset>
        <FormError error={saving.error} />
      </form>
    </Sheet>
  );
}
