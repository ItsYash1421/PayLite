"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Skeleton } from "@/components/ui";
import { useLogout, useMe } from "@/features/auth/hooks";
import { ROLE_LABELS } from "@/features/auth/types";
import { LiveIndicator } from "@/features/live/LiveIndicator";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { BrandMark } from "./BrandMark";
import type { NavItem } from "./navigation";
import { NavLinks } from "./NavLinks";
import { PageTitle } from "./PageTitle";

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-control border border-line bg-surface text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg";

type AppShellProps = {
  nav: NavItem[];
  home: string;
  tagline: string;
  live?: boolean;
  children: ReactNode;
};

export function AppShell({ nav, home, tagline, live = false, children }: AppShellProps) {
  const me = useMe();
  const logout = useLogout();

  return (
    <div className="min-h-dvh lg:pl-sidebar">
      <aside className="fixed inset-y-0 left-0 hidden w-sidebar flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link href={home} className="px-2">
          <BrandMark tagline={tagline} />
        </Link>
        <nav aria-label="Main" className="mt-8 flex flex-col gap-0.5">
          <NavLinks items={nav} variant="sidebar" />
        </nav>
        <div className="mt-auto border-t border-line px-2 pt-4">
          {me.data ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={me.data.fullName} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{me.data.fullName}</p>
                <p className="truncate text-xs text-fg-muted">
                  {ROLE_LABELS[me.data.role]} · {me.data.email}
                </p>
              </div>
              <button
                onClick={() => logout.mutate()}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-control p-1.5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-danger"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : (
            <Skeleton className="h-9" />
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="flex h-topbar items-center gap-4 px-5 sm:px-8">
          <Link href={home} className="lg:hidden">
            <BrandMark tagline={false} />
          </Link>
          <div className="hidden min-w-0 flex-1 lg:block">
            <PageTitle />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {live && <LiveIndicator />}
            <ThemeToggle className={iconButton} />
            <button onClick={() => logout.mutate()} aria-label="Sign out" className={`${iconButton} lg:hidden`}>
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
        <nav aria-label="Mobile" className="flex gap-5 overflow-x-auto px-5 [scrollbar-width:none] sm:px-8 lg:hidden">
          <NavLinks items={nav} variant="mobile" />
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-7">{children}</main>
    </div>
  );
}
