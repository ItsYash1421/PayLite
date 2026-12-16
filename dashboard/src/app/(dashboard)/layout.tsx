import { DashboardFrame } from "@/features/shell/DashboardFrame";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return <DashboardFrame>{children}</DashboardFrame>;
}
