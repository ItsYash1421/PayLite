import { DetailList } from "@/components/ui";
import { BUSINESS_TYPES, CATEGORIES, labelOf, maskedAccount } from "../labels";
import type { Kyc } from "../types";

export function businessDetails(kyc: Kyc): [string, string | undefined][] {
  return [
    ["Legal name", kyc.legalName],
    ["Type", labelOf(BUSINESS_TYPES, kyc.businessType)],
    ["Category", labelOf(CATEGORIES, kyc.category)],
    ["City", kyc.city],
  ];
}

export function documentDetails(kyc: Kyc): [string, string | undefined][] {
  return [
    ["PAN", kyc.pan],
    ["GSTIN", kyc.gstin],
    ["Bank account", `${kyc.accountHolder} · ${maskedAccount(kyc.accountLast4)}`],
    ["IFSC", kyc.bankName ? `${kyc.ifsc} · ${kyc.bankName}` : kyc.ifsc],
  ];
}

export function KycSummary({ kyc }: { kyc: Kyc }) {
  return <DetailList items={[...businessDetails(kyc), ...documentDetails(kyc)]} />;
}
