"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Card, Input, Select } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { isApiError } from "@/lib/api-client";
import { useSubmitKyc } from "../hooks";
import { kycErrors, toKycInput, type KycDraft } from "../kyc-rules";
import { BUSINESS_TYPES, CATEGORIES } from "../labels";
import type { BusinessCategory, BusinessType, Kyc } from "../types";
import { KycSteps } from "./KycSteps";

const UPPERCASE: (keyof KycDraft)[] = ["pan", "gstin", "ifsc"];

function initialDraft(kyc: Kyc | undefined, businessName: string): KycDraft {
  return {
    legalName: kyc?.legalName ?? businessName,
    businessType: kyc?.businessType ?? "PROPRIETORSHIP",
    category: kyc?.category ?? "FOOD_AND_BEVERAGES",
    city: kyc?.city ?? "",
    pan: kyc?.pan ?? "",
    gstin: kyc?.gstin ?? "",
    accountHolder: kyc?.accountHolder ?? "",
    accountNumber: "",
    confirmAccountNumber: "",
    ifsc: kyc?.ifsc ?? "",
  };
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="px-6 pb-6">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-fg-muted">{description}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

type KycFormProps = {
  businessName: string;
  kyc?: Kyc;
};

export function KycForm({ businessName, kyc }: KycFormProps) {
  const [draft, setDraft] = useState(() => initialDraft(kyc, businessName));
  const [touched, setTouched] = useState<Set<keyof KycDraft>>(new Set());
  const [attempted, setAttempted] = useState(false);
  const submit = useSubmitKyc();
  const errors = kycErrors(draft);

  const serverError = (field: string) =>
    isApiError(submit.error) ? submit.error.fieldErrors.find((error) => error.field === field)?.message : undefined;
  const errorFor = (field: keyof KycDraft) =>
    (attempted || touched.has(field) ? errors[field] : undefined) ?? serverError(field);

  function bind(field: keyof KycDraft) {
    return {
      name: field,
      value: draft[field],
      error: errorFor(field),
      onChange: (event: { target: { value: string } }) => {
        const value = UPPERCASE.includes(field) ? event.target.value.toUpperCase().trim() : event.target.value;
        setDraft((current) => ({ ...current, [field]: value }));
      },
      onBlur: () => setTouched((current) => new Set(current).add(field)),
    };
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (Object.keys(errors).length === 0) {
      submit.mutate(toKycInput(draft));
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <KycSteps errors={errors} />
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate aria-label="Business KYC">
        <Section title="Business details">
          <Input label="Legal business name" autoComplete="organization" {...bind("legalName")} />
          <Select
            label="Business type"
            options={BUSINESS_TYPES}
            value={draft.businessType}
            onChange={(event) => setDraft({ ...draft, businessType: event.target.value as BusinessType })}
          />
          <Select
            label="Category"
            options={CATEGORIES}
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value as BusinessCategory })}
          />
          <Input label="City" autoComplete="address-level2" {...bind("city")} />
        </Section>
        <Section title="PAN and GST" description="We check the format now; the team verifies it during review.">
          <Input label="PAN" placeholder="ABCPM1234K" maxLength={10} hint="10 characters, like ABCPM1234K" {...bind("pan")} />
          <Input label="GSTIN (optional)" placeholder="29ABCPM1234K1Z5" maxLength={15} {...bind("gstin")} />
        </Section>
        <Section title="Bank account" description="Settlements go here. We only keep the last 4 digits.">
          <Input label="Account holder" autoComplete="name" {...bind("accountHolder")} />
          <Input label="IFSC" placeholder="HDFC0001234" maxLength={11} {...bind("ifsc")} />
          <Input label="Account number" inputMode="numeric" autoComplete="off" {...bind("accountNumber")} />
          <Input label="Confirm account number" inputMode="numeric" autoComplete="off" {...bind("confirmAccountNumber")} />
        </Section>
        <FormError error={submit.error} />
        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={submit.isPending}>
            Submit for review
          </Button>
        </div>
      </form>
    </div>
  );
}
