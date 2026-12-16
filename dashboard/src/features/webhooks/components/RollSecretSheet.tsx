"use client";

import { Button, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { useRollSecret } from "../hooks";
import type { WebhookEndpoint } from "../types";
import { SecretPanel } from "./SecretPanel";

type RollSecretSheetProps = {
  open: boolean;
  onClose: () => void;
  endpoint: WebhookEndpoint;
};

export function RollSecretSheet({ open, onClose, endpoint }: RollSecretSheetProps) {
  const roll = useRollSecret();

  function close() {
    roll.reset();
    onClose();
  }

  if (roll.data) {
    return (
      <Sheet
        open={open}
        onClose={close}
        title="New signing secret"
        description="The old secret stopped working just now. Update your server before the next event."
        footer={<Button onClick={close}>Done</Button>}
      >
        <SecretPanel secret={roll.data.secret} />
      </Sheet>
    );
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Roll the signing secret?"
      description={endpoint.url}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="danger" loading={roll.isPending} onClick={() => roll.mutate(endpoint.id)}>
            Roll secret
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-fg-muted">
          GenzPay signs every request with a new secret right away. Requests signed with {endpoint.secretHint} will
          fail your check until you update it.
        </p>
        <FormError error={roll.error} />
      </div>
    </Sheet>
  );
}
