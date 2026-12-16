import {
  ChartColumn,
  Coins,
  Gift,
  ReceiptText,
  ScanLine,
  ShieldCheck,
  Wallet,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { BannerArt, BannerTone } from "../types";

const ART_ICONS: Record<BannerArt, LucideIcon> = {
  COINS: Coins,
  SCAN: ScanLine,
  WALLET: Wallet,
  SHIELD: ShieldCheck,
  GIFT: Gift,
  CHART: ChartColumn,
  RECEIPT: ReceiptText,
};

const TONES: Record<BannerTone, { card: string; art: string; body: string; cta: string }> = {
  NAVY: { card: "bg-mark text-on-mark", art: "bg-on-mark/15 text-on-mark", body: "text-on-mark/75", cta: "text-on-mark" },
  CYAN: { card: "bg-accent-soft text-fg", art: "bg-accent text-on-accent", body: "text-fg-muted", cta: "text-accent-strong" },
  GREEN: { card: "bg-success-soft text-fg", art: "bg-success text-on-accent", body: "text-fg-muted", cta: "text-success" },
  AMBER: { card: "bg-warning-soft text-fg", art: "bg-warning text-on-accent", body: "text-fg-muted", cta: "text-warning" },
};

type BannerPreviewProps = {
  title: string;
  body: string;
  art: BannerArt;
  tone: BannerTone;
  ctaLabel?: string;
  className?: string;
};

export function BannerPreview({ title, body, art, tone, ctaLabel, className }: BannerPreviewProps) {
  const Icon = ART_ICONS[art];
  const style = TONES[tone];
  return (
    <div className={cn("flex items-center gap-4 rounded-card p-4", style.card, className)}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">{title || "Banner title"}</p>
        <p className={cn("mt-0.5 line-clamp-2 text-[13px]", style.body)}>{body || "One short line of copy"}</p>
        {ctaLabel && (
          <p className={cn("mt-2 inline-flex items-center gap-0.5 text-[13px] font-semibold", style.cta)}>
            {ctaLabel}
            <ChevronRight className="size-3.5" />
          </p>
        )}
      </div>
      <span className={cn("inline-flex size-14 shrink-0 items-center justify-center rounded-2xl", style.art)}>
        <Icon className="size-7" strokeWidth={1.75} />
      </span>
    </div>
  );
}
