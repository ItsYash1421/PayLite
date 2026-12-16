import { describe, expect, it } from "vitest";
import { kycErrors, toKycInput, type KycDraft } from "./kyc-rules";

const valid: KycDraft = {
  legalName: "Brew & Bytes Cafe",
  businessType: "PROPRIETORSHIP",
  category: "FOOD_AND_BEVERAGES",
  city: "Bengaluru",
  pan: "ABCPM1234K",
  gstin: "",
  accountHolder: "Aarav Mehta",
  accountNumber: "5010 0234 8148",
  confirmAccountNumber: "501002348148",
  ifsc: "HDFC0001234",
};

describe("kycErrors", () => {
  it("accepts a complete draft and ignores spaces in account numbers", () => {
    expect(kycErrors(valid)).toEqual({});
  });

  it("flags bad formats and mismatched account numbers", () => {
    const errors = kycErrors({ ...valid, pan: "ABC12", ifsc: "HDFC1234", gstin: "29XX", confirmAccountNumber: "1" });
    expect(Object.keys(errors).sort()).toEqual(["confirmAccountNumber", "gstin", "ifsc", "pan"]);
  });
});

describe("toKycInput", () => {
  it("drops an empty GSTIN and compacts the account number", () => {
    const input = toKycInput(valid);
    expect(input.gstin).toBeUndefined();
    expect(input.accountNumber).toBe("501002348148");
    expect(input).not.toHaveProperty("confirmAccountNumber");
  });
});
