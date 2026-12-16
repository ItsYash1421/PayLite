"use client";

import { Play, Scale } from "lucide-react";
import { useState } from "react";
import { Button, EmptyState, PagedCard } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { useListParams } from "@/lib/use-list-params";
import { RUN_PAGE_SIZE } from "./api";
import { RunNowSheet } from "./components/RunNowSheet";
import { RunsTable } from "./components/RunsTable";
import { SummaryStrip } from "./components/SummaryStrip";
import { useRuns } from "./hooks";

const parseNothing = () => "ALL" as const;

export function ReconciliationScreen() {
  const { page, navigate } = useListParams(parseNothing, "ALL");
  const runs = useRuns(page);
  const [starting, setStarting] = useState(false);

  return (
    <>
      <PageHeader
        description="Each night GenzPay checks yesterday's payments, refunds and payouts against the ledger and the gateway."
        action={
          <Button icon={<Play className="size-4" />} onClick={() => setStarting(true)}>
            Run now
          </Button>
        }
      />
      <div className="flex flex-col gap-5">
        <SummaryStrip />
        <PagedCard
          label="Reconciliation runs"
          query={runs}
          pageSize={RUN_PAGE_SIZE}
          onPageChange={(next) => navigate("ALL", next)}
          empty={
            <EmptyState
              icon={<Scale className="size-5" />}
              title="No runs yet"
              description="The first nightly run happens at 00:30. Start one by hand to check a day right away."
            />
          }
        >
          {(items) => <RunsTable runs={items} />}
        </PagedCard>
      </div>
      {starting && <RunNowSheet open onClose={() => setStarting(false)} />}
    </>
  );
}
