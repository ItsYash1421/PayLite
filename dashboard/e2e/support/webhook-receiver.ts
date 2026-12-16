import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export type ReceivedWebhook = {
  path: string;
  headers: Record<string, string>;
  body: string;
};

export type WebhookReceiver = {
  url: (path: string) => string;
  received: ReceivedWebhook[];
  close: () => Promise<void>;
};

export async function startWebhookReceiver(statusFor: (path: string) => number): Promise<WebhookReceiver> {
  const received: ReceivedWebhook[] = [];
  const server: Server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const headers = Object.fromEntries(
        Object.entries(request.headers).map(([name, value]) => [name, String(value)]),
      );
      received.push({ path: request.url ?? "/", headers, body });
      const status = statusFor(request.url ?? "/");
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(status < 300 ? '{"ok":true}' : '{"error":"try later"}');
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: (path) => `http://127.0.0.1:${port}${path}`,
    received,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

export function signatureMatches(webhook: ReceivedWebhook, secret: string): boolean {
  const header = webhook.headers["genzpay-signature"] ?? "";
  const parts = Object.fromEntries(header.split(",").map((part) => part.split("=") as [string, string]));
  const expected = createHmac("sha256", secret).update(`${parts.t}.${webhook.body}`).digest("hex");
  return parts.v1 === expected;
}
