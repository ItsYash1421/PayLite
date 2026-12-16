import type { Metadata } from "next";
import { AdminOverviewScreen } from "@/features/admin/AdminOverviewScreen";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminOverviewPage() {
  return <AdminOverviewScreen />;
}
