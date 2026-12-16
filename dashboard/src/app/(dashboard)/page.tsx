import type { Metadata } from "next";
import { ActivationGate } from "@/features/business/components/ActivationGate";
import { OverviewScreen } from "@/features/overview/OverviewScreen";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <ActivationGate>
      <OverviewScreen />
    </ActivationGate>
  );
}
