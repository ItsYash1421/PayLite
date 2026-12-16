import { backend, session } from "@/lib/api-client";
import type { LoginInput, SignupInput, User } from "./types";

export const authApi = {
  me: (signal?: AbortSignal) => backend.get<User>("/auth/me", { signal }),
  login: (input: LoginInput) => session.post<{ user: User }>("/api/session", input),
  signup: (input: SignupInput) => session.post<{ user: User }>("/api/session/signup", input),
  logout: () => session.delete("/api/session"),
};
