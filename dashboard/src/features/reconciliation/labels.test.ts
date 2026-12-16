import { describe, expect, it } from "vitest";
import { isOpen, openFirst, recordsChecked } from "./labels";
import type { Mismatch } from "./types";

const mismatch = (id: string, resolvedAt?: string): Mismatch => ({
  id,
  runId: "run",
  kind: "AMOUNT_MISMATCH",
  referenceType: "PAYMENT",
  reference: `payment:${id}`,
  detail: "",
  createdAt: "2026-12-16T00:30:00Z",
  resolvedAt,
});

describe("reconciliation labels", () => {
  it("adds up the records a run checked, leaving journals out", () => {
    expect(recordsChecked({ payments: 10, refunds: 2, payouts: 1, journals: 13, gatewayChecked: 3, gatewaySkipped: 1 })).toBe(13);
  });

  it("puts open mismatches before resolved ones and keeps their order", () => {
    const sorted = openFirst([mismatch("a", "2026-12-16T05:00:00Z"), mismatch("b"), mismatch("c")]);
    expect(sorted.map((item) => item.id)).toEqual(["b", "c", "a"]);
    expect(isOpen(sorted[0])).toBe(true);
  });
});
