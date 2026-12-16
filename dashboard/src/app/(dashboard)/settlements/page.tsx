import type { Metadata } from "next";
import { SettlementsScreen } from "@/features/settlements/SettlementsScreen";

export const metadata: Metadata = { title: "Settlements" };

export default function SettlementsPage() {
  return <SettlementsScreen />;
}
