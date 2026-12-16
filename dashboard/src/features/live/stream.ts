import { UNAUTHENTICATED_EVENT } from "@/lib/api-client";
import { createSseParser, type SseMessage } from "@/lib/sse";

const LIVE_STREAM_URL = "/api/live";
const INITIAL_DELAY_MS = 1_000;
const MAX_DELAY_MS = 30_000;

type StreamHandlers = {
  onOpen: () => void;
  onMessage: (message: SseMessage) => void;
  onDown: () => void;
};

export function connectMerchantStream(handlers: StreamHandlers): () => void {
  let stopped = false;
  let controller: AbortController | null = null;
  let retryTimer: number | undefined;
  let delay = INITIAL_DELAY_MS;

  async function connect() {
    controller = new AbortController();
    try {
      const response = await fetch(LIVE_STREAM_URL, {
        headers: { Accept: "text/event-stream" },
        signal: controller.signal,
        cache: "no-store",
      });
      if (response.status === 401) {
        window.dispatchEvent(new Event(UNAUTHENTICATED_EVENT));
        return;
      }
      if (!response.ok || !response.body) {
        throw new Error(`Stream failed with ${response.status}`);
      }
      const parser = createSseParser((message) => {
        if (message.event === "ready") {
          delay = INITIAL_DELAY_MS;
          handlers.onOpen();
        } else {
          handlers.onMessage(message);
        }
      });
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        parser.feed(value);
      }
    } catch {
      if (stopped) {
        return;
      }
    }
    if (!stopped) {
      handlers.onDown();
      retryTimer = window.setTimeout(connect, delay);
      delay = Math.min(delay * 2, MAX_DELAY_MS);
    }
  }

  connect();

  return () => {
    stopped = true;
    window.clearTimeout(retryTimer);
    controller?.abort();
  };
}
