import { callAuth, endSession, startSession } from "@/features/auth/session-server";

export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  return startSession(await callAuth("login", { email, password }));
}

export function DELETE() {
  return endSession();
}
