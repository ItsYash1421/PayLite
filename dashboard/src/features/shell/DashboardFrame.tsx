"use client";

import type { ReactNode } from "react";
import { SessionGuard } from "@/features/auth/SessionGuard";
import { LiveEventsProvider } from "@/features/live/LiveEventsProvider";
import { AppShell } from "./AppShell";
import { MERCHANT_NAV } from "./navigation";

export function DashboardFrame({ children }: { children: ReactNode }) {
  return (
    <LiveEventsProvider>
      <SessionGuard />
      <AppShell nav={MERCHANT_NAV} home="/" tagline="for Business" live>
        {children}
      </AppShell>
    </LiveEventsProvider>
  );
}
