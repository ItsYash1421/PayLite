import { describe, expect, it } from "vitest";
import { EVENT_LABELS, attemptLabel, attemptSucceeded, isWaiting, prettyPayload, responseLabel, urlProblem } from "./labels";

describe("webhook labels", () => {
  it("names every event, including the test event", () => {
    expect(EVENT_LABELS["payment.succeeded"]).toBe("Payment succeeded");
    expect(EVENT_LABELS["webhook.test"]).toBe("Test event");
  });

  it("describes the last response by code, then by error", () => {
    expect(responseLabel({ lastStatusCode: 500 })).toBe("HTTP 500");
    expect(responseLabel({ lastError: "Could not connect to the endpoint" })).toBe("Could not connect to the endpoint");
    expect(responseLabel({})).toBe("Not sent yet");
  });

  it("treats only 2xx answers as delivered", () => {
    const attempt = { attempt: 1, attemptedAt: "2026-12-16T10:00:00Z", durationMs: 40 };
    expect(attemptSucceeded({ ...attempt, statusCode: 204 })).toBe(true);
    expect(attemptSucceeded({ ...attempt, statusCode: 302 })).toBe(false);
    expect(attemptLabel({ ...attempt, error: "No answer within 10 seconds" })).toBe("No answer within 10 seconds");
  });

  it("knows which deliveries are still in flight", () => {
    expect(isWaiting("PENDING")).toBe(true);
    expect(isWaiting("RETRYING")).toBe(true);
    expect(isWaiting("DEAD")).toBe(false);
  });

  it("indents JSON payloads and leaves anything else as it is", () => {
    expect(prettyPayload('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyPayload("not json")).toBe("not json");
  });

  it("checks endpoint URLs before sending", () => {
    expect(urlProblem("")).toBeUndefined();
    expect(urlProblem("https://shop.example.com/hooks")).toBeUndefined();
    expect(urlProblem("ftp://shop.example.com")).toBe("Use an https URL");
    expect(urlProblem("shop.example.com")).toBe("Enter a full URL like https://example.com/webhooks");
  });
});
