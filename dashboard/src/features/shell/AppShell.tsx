"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Skeleton } from "@/components/ui";
import { useLogout, useMe } from "@/features/auth/hooks";
import { LiveIndicator } from "@/features/live/LiveIndicator";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { BrandMark } from "./BrandMark";
import { NavLinks } from "./NavLinks";

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const logout = useLogout();

  return (
    <div className="min-h-dvh lg:pl-sidebar">
      <aside className="fixed inset-y-0 left-0 hidden w-sidebar flex-col border-r border-line bg-surface p-5 lg:flex">
        <Link href="/" className="px-2 py-1">
          <BrandMark />
        </Link>
        <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
          <NavLinks variant="sidebar" />
        </nav>
        <div className="mt-auto rounded-2xl bg-surface-2 p-3">
          {me.data ? (
            <div className="flex items-center gap-3">
              <Avatar name={me.data.fullName} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{me.data.fullName}</p>
                <p className="truncate text-xs text-fg-muted">
                  {me.data.role === "MERCHANT_ADMIN" ? "Admin" : "Viewer"} · {me.data.email}
                </p>
              </div>
              <button
                onClick={() => logout.mutate()}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-full p-2 text-fg-muted transition-colors hover:bg-surface hover:text-danger"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : (
            <Skeleton className="h-10" />
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <LiveIndicator />
            <ThemeToggle />
            <button
              onClick={() => logout.mutate()}
              aria-label="Sign out"
              className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-fg-muted lg:hidden"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
        <nav aria-label="Mobile" className="mx-auto flex max-w-6xl gap-1 px-5 pb-3 sm:px-8 lg:hidden">
          <NavLinks variant="mobile" />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}
