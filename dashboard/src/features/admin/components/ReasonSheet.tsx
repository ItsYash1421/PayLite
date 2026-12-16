"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";

const MAX_REASON = 255;

type ReasonSheetProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  placeholder: string;
  fieldLabel?: string;
  tone?: "primary" | "danger";
  pending: boolean;
  error: unknown;
  onConfirm: (reason: string) => void;
  onClose: () => void;
};

export function ReasonSheet(props: ReasonSheetProps) {
  const [reason, setReason] = useState("");
  const { open, title, description, confirmLabel, placeholder, pending, error, onConfirm, onClose } = props;
  const { fieldLabel = "Reason", tone = "danger" } = props;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim()) {
      onConfirm(reason.trim());
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="reason-form" variant={tone} loading={pending} disabled={!reason.trim()}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id="reason-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label={fieldLabel}
          value={reason}
          maxLength={MAX_REASON}
          placeholder={placeholder}
          onChange={(event) => setReason(event.target.value)}
          autoFocus
        />
        <FormError error={error} />
      </form>
    </Sheet>
  );
}
