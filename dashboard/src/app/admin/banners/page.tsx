import type { Metadata } from "next";
import { BannersScreen } from "@/features/app-config/BannersScreen";

export const metadata: Metadata = { title: "Home banners" };

export default function AdminBannersPage() {
  return <BannersScreen />;
}
