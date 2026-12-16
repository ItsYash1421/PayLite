"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/cn";
import { isActive, type NavItem } from "./navigation";

type Variant = "sidebar" | "mobile";

const styles: Record<Variant, { base: string; active: string; idle: string }> = {
  sidebar: {
    base: "flex items-center gap-2.5 rounded-control px-3 py-2 text-sm transition-colors",
    active: "bg-accent-soft font-semibold text-brand [&>svg]:text-accent-strong",
    idle: "font-medium text-fg-muted hover:bg-surface-2 hover:text-fg",
  },
  mobile: {
    base: "-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors",
    active: "border-accent font-semibold text-fg",
    idle: "border-transparent font-medium text-fg-muted hover:text-fg",
  },
};

type LinksProps = {
  items: NavItem[];
  variant: Variant;
};

function Links({ items, variant, pathname }: LinksProps & { pathname: string | null }) {
  const style = styles[variant];
  return items.map(({ href, label, icon: Icon }) => {
    const active = pathname !== null && isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(style.base, active ? style.active : style.idle)}
      >
        {variant === "sidebar" && <Icon className="size-4.5" />}
        {label}
      </Link>
    );
  });
}

function ActiveLinks(props: LinksProps) {
  return <Links {...props} pathname={usePathname()} />;
}

export function NavLinks(props: LinksProps) {
  return (
    <Suspense fallback={<Links {...props} pathname={null} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}
