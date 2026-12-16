import { callAuth, readAuth, startSession } from "@/features/auth/session-server";

function invitePath(token: string): string {
  return `invites/${encodeURIComponent(token)}`;
}

export async function GET(_request: Request, { params }: RouteContext<"/api/session/invite/[token]">) {
  const { token } = await params;
  return readAuth(invitePath(token));
}

export async function POST(request: Request, { params }: RouteContext<"/api/session/invite/[token]">) {
  const { token } = await params;
  const { fullName, password } = await request.json().catch(() => ({}));
  const idempotencyKey = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  return startSession(await callAuth(`${invitePath(token)}/accept`, { fullName, password }, idempotencyKey));
}
