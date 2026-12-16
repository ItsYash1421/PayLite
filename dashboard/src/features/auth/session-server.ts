import { NextResponse } from "next/server";
import { BACKEND_URL, ROLE_COOKIE, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-cookie";
import { DASHBOARD_ROLES, type AuthResponse } from "./types";

const NOT_A_MERCHANT = {
  code: "FORBIDDEN",
  message: "This dashboard is for merchant accounts. Customers sign in on the GenzPay app.",
};

const UNREACHABLE = {
  code: "BACKEND_UNAVAILABLE",
  message: "GenzPay is not reachable right now. Try again in a moment.",
};

async function authFetch(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${BACKEND_URL}/api/v1/auth/${path}`, { ...init, cache: "no-store" });
  } catch {
    return Response.json(UNREACHABLE, { status: 503 });
  }
}

export function callAuth(path: string, body: unknown, idempotencyKey?: string): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  return authFetch(path, { method: "POST", headers, body: JSON.stringify(body) });
}

export async function readAuth(path: string): Promise<Response> {
  const upstream = await authFetch(path, { headers: { Accept: "application/json" } });
  return new Response(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json" } });
}

export async function startSession(upstream: Response): Promise<NextResponse> {
  const body = await upstream.json().catch(() => UNREACHABLE);
  if (!upstream.ok) {
    return NextResponse.json(body, { status: upstream.status });
  }
  const auth = body as AuthResponse;
  if (!DASHBOARD_ROLES.includes(auth.user.role)) {
    return NextResponse.json(NOT_A_MERCHANT, { status: 403 });
  }
  const response = NextResponse.json({ user: auth.user }, { status: upstream.status });
  response.cookies.set(SESSION_COOKIE, auth.accessToken, sessionCookieOptions(auth.expiresAt));
  response.cookies.set(ROLE_COOKIE, auth.user.role, sessionCookieOptions(auth.expiresAt));
  return response;
}

export function endSession(): NextResponse {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(ROLE_COOKIE);
  return response;
}
