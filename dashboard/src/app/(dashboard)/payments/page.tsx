import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentsScreen } from "@/features/payments/PaymentsScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <PaymentsScreen />
    </Suspense>
  );
}
