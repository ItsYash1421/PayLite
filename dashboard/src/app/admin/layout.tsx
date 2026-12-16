import { AdminFrame } from "@/features/shell/AdminFrame";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminFrame>{children}</AdminFrame>;
}
