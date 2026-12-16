"use client";

import { Link2Off } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { FormEvent } from "react";
import { Button, buttonClass, EmptyState, Input, Skeleton } from "@/components/ui";
import { isApiError } from "@/lib/api-client";
import { useAcceptInvite, useInvitePreview } from "../hooks";
import { ROLE_LABELS } from "../types";
import { FormError } from "./FormError";

const MIN_PASSWORD = 8;

export function AcceptInvite() {
  const { token } = useParams<{ token: string }>();
  const preview = useInvitePreview(token);
  const accept = useAcceptInvite(token);
  const fieldError = (field: string) =>
    isApiError(accept.error) ? accept.error.fieldErrors.find((error) => error.field === field)?.message : undefined;

  if (preview.isPending) {
    return <Skeleton className="h-64" />;
  }
  if (preview.isError) {
    return (
      <EmptyState
        className="py-6"
        icon={<Link2Off className="size-5" />}
        title="This invite link doesn't work"
        description="It may have expired, been used already or been revoked. Ask your admin for a new one."
        action={
          <Link href="/login" className={buttonClass({ variant: "secondary", size: "sm" })}>
            Go to sign in
          </Link>
        }
      />
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    accept.mutate({ fullName: String(form.get("fullName")), password: String(form.get("password")) });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="rounded-control bg-surface-2 px-3.5 py-2.5 text-[13px]">
        Join <strong className="font-semibold">{preview.data.businessName}</strong> as a{" "}
        {ROLE_LABELS[preview.data.role].toLowerCase()} with <strong className="font-semibold">{preview.data.email}</strong>.
      </p>
      <Input label="Your name" name="fullName" autoComplete="name" required autoFocus error={fieldError("fullName")} />
      <Input
        label="Create a password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
        hint={`At least ${MIN_PASSWORD} characters`}
        error={fieldError("password")}
      />
      <FormError error={accept.error} />
      <Button type="submit" size="lg" block className="mt-1" loading={accept.isPending}>
        Join team
      </Button>
    </form>
  );
}
