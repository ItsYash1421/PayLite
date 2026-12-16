"use client";

import { useState, type FormEvent } from "react";
import { Button, CopyButton, Input, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { inviteLink } from "../api";
import { useInvite } from "../hooks";

type InviteSheetProps = {
  open: boolean;
  onClose: () => void;
};

export function InviteSheet({ open, onClose }: InviteSheetProps) {
  const [email, setEmail] = useState("");
  const invite = useInvite();
  const link = invite.data ? inviteLink(invite.data.token) : null;

  function close() {
    invite.reset();
    setEmail("");
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    invite.mutate(email.trim());
  }

  if (link && invite.data) {
    return (
      <Sheet
        open={open}
        onClose={close}
        title="Invite ready"
        description={`Send this link to ${invite.data.invite.email}. It works once and expires in 7 days.`}
        footer={<Button onClick={close}>Done</Button>}
      >
        <div className="flex flex-col gap-3">
          <p
            data-testid="invite-link"
            className="rounded-control border border-line bg-surface-2 px-3.5 py-2.5 font-mono text-xs break-all"
          >
            {link}
          </p>
          <div>
            <CopyButton value={link} label="Copy link" variant="primary" />
          </div>
          <p className="text-xs text-fg-muted">For your security we only show this link once.</p>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Invite a team member"
      description="They join as a viewer: they can see payments and payouts but can't refund or withdraw."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="invite-form" loading={invite.isPending} disabled={!email.includes("@")}>
            Create invite link
          </Button>
        </>
      }
    >
      <form id="invite-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label="Work email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoFocus
        />
        <FormError error={invite.error} />
      </form>
    </Sheet>
  );
}
