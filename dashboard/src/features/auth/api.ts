import { backend, session } from "@/lib/api-client";
import type { InvitePreview } from "@/features/team/types";
import type { AcceptInviteInput, LoginInput, SignupInput, User } from "./types";

export const authApi = {
  me: (signal?: AbortSignal) => backend.get<User>("/auth/me", { signal }),
  login: (input: LoginInput) => session.post<{ user: User }>("/api/session", input),
  signup: (input: SignupInput) => session.post<{ user: User }>("/api/session/signup", input),
  logout: () => session.delete("/api/session"),
  invite: (token: string) => session.get<InvitePreview>(`/api/session/invite/${encodeURIComponent(token)}`),
  acceptInvite: (token: string, input: AcceptInviteInput) =>
    session.post<{ user: User }>(`/api/session/invite/${encodeURIComponent(token)}`, input),
};
