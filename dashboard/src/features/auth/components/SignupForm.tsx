"use client";

import { ArrowRight } from "lucide-react";
import type { FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { isApiError } from "@/lib/api-client";
import { useSignup } from "../hooks";
import { FormError } from "./FormError";

const MIN_PASSWORD = 8;

export function SignupForm() {
  const signup = useSignup();
  const fieldError = (field: string) =>
    isApiError(signup.error) ? signup.error.fieldErrors.find((error) => error.field === field)?.message : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    signup.mutate({
      businessName: String(form.get("businessName")),
      fullName: String(form.get("fullName")),
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Input label="Business name" name="businessName" autoComplete="organization" required autoFocus />
      <Input label="Your name" name="fullName" autoComplete="name" required error={fieldError("fullName")} />
      <Input label="Work email" name="email" type="email" autoComplete="email" required error={fieldError("email")} />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
        hint={`At least ${MIN_PASSWORD} characters`}
        error={fieldError("password")}
      />
      <FormError error={signup.error} />
      <Button type="submit" size="lg" block loading={signup.isPending}>
        Create merchant account
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
