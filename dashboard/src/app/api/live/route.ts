import { cookies } from "next/headers";
import { BACKEND_URL, SESSION_COOKIE } from "@/lib/session-cookie";

export async function GET(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return Response.json({ code: "UNAUTHENTICATED", message: "Sign in to continue" }, { status: 401 });
  }
  const upstream = await fetch(`${BACKEND_URL}/api/v1/merchant/events`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
    signal: request.signal,
    cache: "no-store",
  }).catch(() => null);
  if (!upstream) {
    return Response.json({ code: "BACKEND_UNAVAILABLE", message: "Live updates are unavailable" }, { status: 503 });
  }
  if (!upstream.ok || !upstream.body) {
    return new Response(upstream.body, { status: upstream.status, headers: upstream.headers });
  }
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
