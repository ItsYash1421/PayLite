"use client";

import type { ReactNode } from "react";
import { SessionGuard } from "@/features/auth/SessionGuard";
import { ADMIN_HOME } from "@/features/auth/types";
import { AppShell } from "./AppShell";
import { ADMIN_NAV } from "./navigation";

export function AdminFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <SessionGuard />
      <AppShell nav={ADMIN_NAV} home={ADMIN_HOME} tagline="Admin console">
        {children}
      </AppShell>
    </>
  );
}
