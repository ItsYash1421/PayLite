import { LayoutGrid, ReceiptText, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/payments", label: "Payments", icon: ReceiptText },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function titleFor(pathname: string): string {
  if (pathname.startsWith("/payments/")) {
    return "Payment details";
  }
  return NAV_ITEMS.find((item) => isActive(pathname, item.href))?.label ?? "Dashboard";
}
