import {
  CloudDownload,
  Landmark,
  LayoutGrid,
  Megaphone,
  QrCode,
  ReceiptText,
  Scale,
  SlidersHorizontal,
  Store,
  Users,
  WalletCards,
  Webhook,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const MERCHANT_NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/payments", label: "Payments", icon: ReceiptText },
  { href: "/qr", label: "QR code", icon: QrCode },
  { href: "/settlements", label: "Settlements", icon: Landmark },
  { href: "/team", label: "Team", icon: Users },
  { href: "/webhooks", label: "Webhooks", icon: Webhook },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/merchants", label: "Merchants", icon: Store },
  { href: "/admin/payouts", label: "Payouts", icon: WalletCards },
  { href: "/admin/reconciliation", label: "Reconciliation", icon: Scale },
  { href: "/admin/banners", label: "Home banners", icon: Megaphone },
  { href: "/admin/flags", label: "Feature flags", icon: SlidersHorizontal },
  { href: "/admin/app-updates", label: "App updates", icon: CloudDownload },
];

const ROOTS = ["/", "/admin"];

const DETAIL_TITLES: [prefix: string, title: string][] = [
  ["/payments/", "Payment details"],
  ["/admin/merchants/", "Review merchant"],
  ["/admin/reconciliation/", "Reconciliation run"],
];

export function isActive(pathname: string, href: string): boolean {
  return ROOTS.includes(href) ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function titleFor(pathname: string): string {
  const detail = DETAIL_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  if (detail) {
    return detail[1];
  }
  return [...MERCHANT_NAV, ...ADMIN_NAV].find((item) => isActive(pathname, item.href))?.label ?? "Dashboard";
}
