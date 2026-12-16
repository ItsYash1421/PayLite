import type { Metadata } from "next";
import { Suspense } from "react";
import { RunDetailScreen } from "@/features/reconciliation/RunDetailScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Reconciliation run" };

async function RunDetail({ params }: { params: PageProps<"/admin/reconciliation/[id]">["params"] }) {
  const { id } = await params;
  return <RunDetailScreen id={id} />;
}

export default function AdminReconciliationRunPage({ params }: PageProps<"/admin/reconciliation/[id]">) {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <RunDetail params={params} />
    </Suspense>
  );
}
