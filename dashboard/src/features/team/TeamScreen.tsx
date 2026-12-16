"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { Button, Card, QueryView } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { isMerchantAdmin } from "@/features/auth/types";
import { PageHeader } from "@/features/shell/PageHeader";
import { InviteSheet } from "./components/InviteSheet";
import { TeamTable } from "./components/TeamTable";
import { useTeam } from "./hooks";

export function TeamScreen() {
  const [inviting, setInviting] = useState(false);
  const team = useTeam();
  const me = useMe();
  const canManage = isMerchantAdmin(me.data);

  return (
    <>
      <PageHeader
        description="People who can see this dashboard. Viewers can't refund or withdraw."
        action={
          canManage && (
            <Button icon={<UserPlus className="size-4" />} onClick={() => setInviting(true)}>
              Invite member
            </Button>
          )
        }
      />
      <Card padded={false} className="overflow-hidden" role="region" aria-label="Team members">
        <QueryView query={team}>
          {(data) => <TeamTable team={data} currentUserId={me.data?.id} canManage={canManage} />}
        </QueryView>
      </Card>
      <InviteSheet open={inviting} onClose={() => setInviting(false)} />
    </>
  );
}
