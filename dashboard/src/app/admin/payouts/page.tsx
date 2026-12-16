import type { Metadata } from "next";
import { Suspense } from "react";
import { ScreenFallback } from "@/features/shell/ScreenFallback";
import { PayoutsScreen } from "@/features/admin/PayoutsScreen";

export const metadata: Metadata = { title: "Payouts" };

export default function AdminPayoutsPage() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <PayoutsScreen />
    </Suspense>
  );
}
