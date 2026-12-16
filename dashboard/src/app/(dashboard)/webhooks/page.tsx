import type { Metadata } from "next";
import { Suspense } from "react";
import { WebhooksScreen } from "@/features/webhooks/WebhooksScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Webhooks" };

export default function WebhooksPage() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <WebhooksScreen />
    </Suspense>
  );
}
