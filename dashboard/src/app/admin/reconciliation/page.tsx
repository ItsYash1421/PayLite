import type { Metadata } from "next";
import { Suspense } from "react";
import { ReconciliationScreen } from "@/features/reconciliation/ReconciliationScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Reconciliation" };

export default function AdminReconciliationPage() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <ReconciliationScreen />
    </Suspense>
  );
}
