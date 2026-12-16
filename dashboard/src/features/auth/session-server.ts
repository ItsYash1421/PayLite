import { NextResponse } from "next/server";
import { BACKEND_URL, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-cookie";
import { MERCHANT_ROLES, type AuthResponse } from "./types";

const NOT_A_MERCHANT = {
  code: "FORBIDDEN",
  message: "This dashboard is for merchant accounts. Customers sign in on the GenzPay app.",
};

const UNREACHABLE = {
  code: "BACKEND_UNAVAILABLE",
  message: "GenzPay is not reachable right now. Try again in a moment.",
};

export async function callAuth(path: string, body: unknown, idempotencyKey?: string): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  try {
    return await fetch(`${BACKEND_URL}/api/v1/auth/${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return Response.json(UNREACHABLE, { status: 503 });
  }
}

export async function startSession(upstream: Response): Promise<NextResponse> {
  const body = await upstream.json().catch(() => UNREACHABLE);
  if (!upstream.ok) {
    return NextResponse.json(body, { status: upstream.status });
  }
  const auth = body as AuthResponse;
  if (!MERCHANT_ROLES.includes(auth.user.role)) {
    return NextResponse.json(NOT_A_MERCHANT, { status: 403 });
  }
  const response = NextResponse.json({ user: auth.user }, { status: upstream.status });
  response.cookies.set(SESSION_COOKIE, auth.accessToken, sessionCookieOptions(auth.expiresAt));
  return response;
}

export function endSession(): NextResponse {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
