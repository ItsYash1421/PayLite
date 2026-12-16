import { describe, expect, it } from "vitest";
import {
  displayDay,
  formatFullDay,
  formatPercent,
  initials,
  paiseToRupeeInput,
  parseRupeesToPaise,
  splitPaise,
} from "./format";

describe("parseRupeesToPaise", () => {
  it.each([
    ["250", 25_000],
    ["99.5", 9_950],
    ["99.50", 9_950],
    ["0.01", 1],
    [" 1,200.75 ", 120_075],
    ["0.1", 10],
  ])("reads %s as %i paise without floating point", (input, paise) => {
    expect(parseRupeesToPaise(input)).toBe(paise);
  });

  it.each(["", "0", "0.00", "-5", "1.234", "abc", "12.3.4", "1e3", "."])("rejects %j", (input) => {
    expect(parseRupeesToPaise(input)).toBeNull();
  });

  it("round-trips through the refund input format", () => {
    expect(parseRupeesToPaise(paiseToRupeeInput(1_234_567))).toBe(1_234_567);
    expect(paiseToRupeeInput(5)).toBe("0.05");
  });
});

describe("splitPaise", () => {
  it("groups rupees the Indian way and pads paise", () => {
    expect(splitPaise(1_234_567_809)).toEqual({ whole: "1,23,45,678", fraction: "09", negative: false });
    expect(splitPaise(-150)).toEqual({ whole: "1", fraction: "50", negative: true });
  });
});

describe("formatPercent", () => {
  it("shows a dash when there is no rate yet", () => {
    expect(formatPercent(undefined)).toBe("—");
    expect(formatPercent(2 / 3)).toBe("66.7%");
    expect(formatPercent(1)).toBe("100%");
  });
});

describe("initials", () => {
  it("uses first and last words", () => {
    expect(initials("Masala chai large")).toBe("ML");
    expect(initials("coffee")).toBe("CO");
  });
});

describe("display days", () => {
  it("counts days in India time, not UTC", () => {
    const lateEveningUtc = Date.parse("2026-12-15T20:00:00Z");
    expect(displayDay(0, lateEveningUtc)).toBe("2026-12-16");
    expect(displayDay(1, lateEveningUtc)).toBe("2026-12-15");
  });

  it("writes a day with its year", () => {
    expect(formatFullDay("2026-12-15")).toBe("15 Dec 2026");
  });
});
