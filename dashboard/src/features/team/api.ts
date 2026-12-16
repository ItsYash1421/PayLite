import { backend } from "@/lib/api-client";
import type { CreatedInvite, Team } from "./types";

export const teamApi = {
  team: (signal?: AbortSignal) => backend.get<Team>("/merchant/team", { signal }),
  invite: (email: string, idempotencyKey: string) =>
    backend.post<CreatedInvite>("/merchant/team/invites", { email }, { idempotencyKey }),
  revoke: (inviteId: string, idempotencyKey: string) =>
    backend.post<void>(`/merchant/team/invites/${inviteId}/revoke`, {}, { idempotencyKey }),
};

export function inviteLink(token: string): string {
  return `${window.location.origin}/invite/${token}`;
}
