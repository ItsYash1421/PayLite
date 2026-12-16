"use client";

import { Avatar, Badge, Button, DataTable, type Column } from "@/components/ui";
import { ROLE_LABELS } from "@/features/auth/types";
import { formatDateTime } from "@/lib/format";
import { useRevokeInvite } from "../hooks";
import type { Team, TeamInvite, TeamMember } from "../types";

type Row = { kind: "member"; member: TeamMember } | { kind: "invite"; invite: TeamInvite };

function RevokeButton({ invite }: { invite: TeamInvite }) {
  const revoke = useRevokeInvite();
  return (
    <Button variant="ghost" size="sm" loading={revoke.isPending} onClick={() => revoke.mutate(invite.id)}>
      Revoke
    </Button>
  );
}

function columns(currentUserId: string | undefined, canManage: boolean): Column<Row>[] {
  return [
    {
      header: "Member",
      mobile: "primary",
      cell: (row) => {
        const name = row.kind === "member" ? row.member.fullName : row.invite.email;
        const detail =
          row.kind === "member"
            ? `${row.member.email}${row.member.id === currentUserId ? " · you" : ""}`
            : `Invited ${formatDateTime(row.invite.createdAt)}`;
        return (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="truncate text-xs text-fg-muted">{detail}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: "Role",
      width: "8rem",
      cell: (row) => {
        const role = row.kind === "member" ? row.member.role : row.invite.role;
        return <Badge tone={role === "MERCHANT_ADMIN" ? "info" : "neutral"}>{ROLE_LABELS[role]}</Badge>;
      },
    },
    {
      header: "Status",
      width: "8rem",
      cell: (row) =>
        row.kind === "member" ? (
          <Badge tone="success" dot>
            Active
          </Badge>
        ) : (
          <Badge tone="accent" dot>
            Invite sent
          </Badge>
        ),
    },
    {
      header: "Action",
      width: "6rem",
      align: "right",
      mobile: "trailing",
      cell: (row) => (row.kind === "invite" && canManage ? <RevokeButton invite={row.invite} /> : null),
    },
  ];
}

type TeamTableProps = {
  team: Team;
  currentUserId?: string;
  canManage: boolean;
};

export function TeamTable({ team, currentUserId, canManage }: TeamTableProps) {
  const rows: Row[] = [
    ...team.members.map((member) => ({ kind: "member" as const, member })),
    ...team.invites.map((invite) => ({ kind: "invite" as const, invite })),
  ];
  return (
    <DataTable
      rows={rows}
      columns={columns(currentUserId, canManage)}
      rowKey={(row) => (row.kind === "member" ? row.member.id : row.invite.id)}
    />
  );
}
