import type { Metadata } from "next";
import { AppUpdatesScreen } from "@/features/app-updates/AppUpdatesScreen";

export const metadata: Metadata = { title: "App updates" };

export default function AdminAppUpdatesPage() {
  return <AppUpdatesScreen />;
}
