import { describe, expect, it } from "vitest";
import { createSseParser, type SseMessage } from "./sse";

function parse(...chunks: string[]): SseMessage[] {
  const messages: SseMessage[] = [];
  const parser = createSseParser((message) => messages.push(message));
  chunks.forEach((chunk) => parser.feed(chunk));
  return messages;
}

describe("createSseParser", () => {
  it("reads Spring's named events with ids", () => {
    expect(parse('event:payment\nid:p1\ndata:{"status":"SUCCEEDED"}\n\n')).toEqual([
      { event: "payment", id: "p1", data: '{"status":"SUCCEEDED"}' },
    ]);
  });

  it("joins events split across network chunks", () => {
    expect(parse("event:rea", "dy\ndata:{}\n", "\n")).toEqual([{ event: "ready", data: "{}", id: undefined }]);
  });

  it("ignores heartbeat comments and handles CRLF", () => {
    expect(parse(":ping\n\n", "data: hello\r\n", "\r\n")).toEqual([{ event: "message", data: "hello", id: undefined }]);
  });

  it("joins multi-line data", () => {
    expect(parse("data:a\ndata:b\n\n")[0].data).toBe("a\nb");
  });
});
