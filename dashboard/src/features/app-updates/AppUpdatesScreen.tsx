"use client";

import { CloudDownload } from "lucide-react";
import { useState } from "react";
import { Card, EmptyState, Notice, QueryView, useToast } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { ReleasesTable } from "./components/ReleasesTable";
import { RollbackSheet } from "./components/RollbackSheet";
import { useAppReleases } from "./hooks";
import { releaseName, servingReleaseIds } from "./labels";
import type { AppRelease } from "./types";

const PUBLISH_COMMAND = 'npm run publish-update -- --platform android --message "What changed"';

export function AppUpdatesScreen() {
  const releases = useAppReleases();
  const toast = useToast();
  const [rollingBack, setRollingBack] = useState<AppRelease | null>(null);

  return (
    <>
      <PageHeader description="Screens the wallet app downloads from GenzPay, without a store release. Phones pick up a live update the next time they open the app." />
      <Notice tone="info" title="Publish from the wallet-app folder" className="mb-4">
        <code className="font-mono text-[12px]">{PUBLISH_COMMAND}</code>. Add --mandatory to ask people to restart
        straight away.
      </Notice>
      <Card padded={false}>
        <QueryView
          query={releases}
          isEmpty={(items) => items.length === 0}
          empty={
            <EmptyState
              icon={<CloudDownload className="size-5" />}
              title="No app updates yet"
              description="Published updates show up here with their status."
            />
          }
        >
          {(items) => <ReleasesTable releases={items} serving={servingReleaseIds(items)} onRollBack={setRollingBack} />}
        </QueryView>
      </Card>
      {rollingBack ? (
        <RollbackSheet
          release={rollingBack}
          onClose={() => setRollingBack(null)}
          onRolledBack={(release) => {
            setRollingBack(null);
            toast.show({ title: `${releaseName(release)} is rolled back`, tone: "success" });
          }}
        />
      ) : null}
    </>
  );
}
