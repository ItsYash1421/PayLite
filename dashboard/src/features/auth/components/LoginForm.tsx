"use client";

import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { safeNext, useLogin } from "../hooks";
import { FormError } from "./FormError";

export function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const login = useLogin(next);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get("email")), password: String(form.get("password")) });
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Input label="Work email" name="email" type="email" autoComplete="email" required autoFocus />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required />
      <FormError error={login.error} />
      <Button type="submit" size="lg" block className="mt-1" loading={login.isPending}>
        Sign in
      </Button>
    </form>
  );
}
