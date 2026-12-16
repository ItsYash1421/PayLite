import type { Metadata } from "next";
import { Suspense } from "react";
import { ScreenFallback } from "@/features/shell/ScreenFallback";
import { MerchantsScreen } from "@/features/admin/MerchantsScreen";

export const metadata: Metadata = { title: "Merchants" };

export default function AdminMerchantsPage() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <MerchantsScreen />
    </Suspense>
  );
}
