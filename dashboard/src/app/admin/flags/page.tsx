import type { Metadata } from "next";
import { FlagsScreen } from "@/features/app-config/FlagsScreen";

export const metadata: Metadata = { title: "Feature flags" };

export default function AdminFlagsPage() {
  return <FlagsScreen />;
}
