import type { Role } from "@/features/auth/types";

export type TeamMember = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  joinedAt: string;
};

export type TeamInvite = {
  id: string;
  email: string;
  role: Role;
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
  createdAt: string;
  expiresAt: string;
};

export type Team = {
  members: TeamMember[];
  invites: TeamInvite[];
};

export type CreatedInvite = {
  invite: TeamInvite;
  token: string;
};

export type InvitePreview = {
  email: string;
  businessName: string;
  role: Role;
  expiresAt: string;
};
