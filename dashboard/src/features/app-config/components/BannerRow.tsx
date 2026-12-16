"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge, Button, type BadgeTone } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { imageSrc, scheduleOf, type BannerSchedule } from "../banner-form";
import { AUDIENCE_OPTIONS, TARGET_OPTIONS, labelOf } from "../options";
import type { Banner } from "../types";
import { BannerImageFrame } from "./BannerImageFrame";
import { BannerPreview } from "./BannerPreview";

const SCHEDULE_BADGES: Record<BannerSchedule, { tone: BadgeTone; label: string }> = {
  live: { tone: "success", label: "Live" },
  scheduled: { tone: "accent", label: "Scheduled" },
  ended: { tone: "neutral", label: "Ended" },
  paused: { tone: "warning", label: "Paused" },
};

type BannerRowProps = {
  banner: Banner;
  onEdit: () => void;
  onDelete: () => void;
};

export function BannerRow({ banner, onEdit, onDelete }: BannerRowProps) {
  const badge = SCHEDULE_BADGES[scheduleOf(banner)];
  return (
    <li className="grid gap-4 border-b border-line p-5 last:border-b-0 md:grid-cols-[minmax(0,22rem)_1fr_auto] md:items-center">
      {banner.imagePath ? (
        <BannerImageFrame
          src={imageSrc(banner.imagePath)}
          alt={banner.title}
          placement={banner.placement}
          className={banner.placement === "HERO" ? "w-[120px]" : undefined}
        />
      ) : (
        <BannerPreview
          title={banner.title}
          body={banner.body}
          art={banner.art}
          tone={banner.tone}
          ctaLabel={banner.ctaLabel}
        />
      )}
      <div className="flex min-w-0 flex-col gap-1.5 text-[13px]">
        {banner.imagePath && (
          <p className="truncate text-sm font-semibold text-fg">
            {banner.title}
            <span className="font-normal text-fg-muted"> · {banner.body}</span>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={badge.tone} dot>
            {badge.label}
          </Badge>
          <Badge tone={banner.placement === "HERO" ? "accent" : "neutral"}>
            {banner.placement === "HERO" ? "Cover" : "Strip"}
          </Badge>
          <Badge>{labelOf(AUDIENCE_OPTIONS, banner.audience)}</Badge>
          <Badge>Priority {banner.priority}</Badge>
        </div>
        <p className="text-fg-muted">
          {banner.ctaTarget ? `Button opens ${labelOf(TARGET_OPTIONS, banner.ctaTarget)}` : "No button"}
          {banner.startsAt && ` · from ${formatDateTime(banner.startsAt)}`}
          {banner.endsAt && ` · until ${formatDateTime(banner.endsAt)}`}
        </p>
        <p className="text-xs text-fg-muted">Updated {formatDateTime(banner.updatedAt)}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={onEdit} aria-label={`Edit ${banner.title}`}>
          <Pencil className="size-3.5" />
          Edit
        </Button>
        <Button variant="ghost" size="sm" onClick={onDelete} aria-label={`Delete ${banner.title}`}>
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}
