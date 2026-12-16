"use client";

import type { ReactNode } from "react";
import { SessionGuard } from "@/features/auth/SessionGuard";
import { LiveEventsProvider } from "@/features/live/LiveEventsProvider";
import { AppShell } from "./AppShell";

export function DashboardFrame({ children }: { children: ReactNode }) {
  return (
    <LiveEventsProvider>
      <SessionGuard />
      <AppShell>{children}</AppShell>
    </LiveEventsProvider>
  );
}
