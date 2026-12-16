import { callAuth, startSession } from "@/features/auth/session-server";

export async function POST(request: Request) {
  const { email, password, fullName, businessName } = await request.json().catch(() => ({}));
  const idempotencyKey = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  return startSession(
    await callAuth("signup", { email, password, fullName, businessName, type: "MERCHANT" }, idempotencyKey),
  );
}
