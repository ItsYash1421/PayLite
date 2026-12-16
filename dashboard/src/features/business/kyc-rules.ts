import type { KycInput } from "./types";

export type KycDraft = Omit<KycInput, "gstin"> & { gstin: string; confirmAccountNumber: string };

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT = /^[0-9]{9,18}$/;

type Rule = (draft: KycDraft) => string | undefined;

const required = (field: keyof KycDraft, label: string): Rule => (draft) =>
  draft[field].trim() === "" ? `${label} is required` : undefined;

export const KYC_RULES: Partial<Record<keyof KycDraft, Rule>> = {
  legalName: required("legalName", "Legal name"),
  city: required("city", "City"),
  pan: (draft) => (PAN.test(draft.pan) ? undefined : "Enter a 10-character PAN like ABCPM1234K"),
  gstin: (draft) => (draft.gstin === "" || GSTIN.test(draft.gstin) ? undefined : "Enter a valid 15-character GSTIN"),
  accountHolder: required("accountHolder", "Account holder"),
  ifsc: (draft) => (IFSC.test(draft.ifsc) ? undefined : "Enter an IFSC like HDFC0001234"),
  accountNumber: (draft) => (ACCOUNT.test(compact(draft.accountNumber)) ? undefined : "Use 9 to 18 digits"),
  confirmAccountNumber: (draft) =>
    compact(draft.confirmAccountNumber) === compact(draft.accountNumber) ? undefined : "Account numbers don't match",
};

export const KYC_STEPS: { title: string; hint: string; fields: (keyof KycDraft)[] }[] = [
  { title: "Business details", hint: "Name, type and category", fields: ["legalName", "city"] },
  { title: "PAN", hint: "Business or owner PAN", fields: ["pan", "gstin"] },
  { title: "Bank account", hint: "Where we settle your money", fields: ["accountHolder", "ifsc", "accountNumber", "confirmAccountNumber"] },
];

export function compact(value: string): string {
  return value.replace(/\s/g, "");
}

export function kycErrors(draft: KycDraft): Partial<Record<keyof KycDraft, string>> {
  return Object.fromEntries(
    Object.entries(KYC_RULES)
      .map(([field, rule]) => [field, rule?.(draft)])
      .filter(([, message]) => message),
  );
}

export function toKycInput(draft: KycDraft): KycInput {
  return {
    legalName: draft.legalName.trim(),
    businessType: draft.businessType,
    category: draft.category,
    city: draft.city.trim(),
    pan: draft.pan,
    gstin: draft.gstin || undefined,
    accountHolder: draft.accountHolder.trim(),
    accountNumber: compact(draft.accountNumber),
    ifsc: draft.ifsc,
  };
}
