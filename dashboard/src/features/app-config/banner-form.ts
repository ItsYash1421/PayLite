import { API_BASE } from "@/lib/api-client";
import type { Banner, BannerArt, BannerAudience, BannerInput, BannerPlacement, BannerTarget, BannerTone } from "./types";

export type BannerDraft = {
  title: string;
  body: string;
  art: BannerArt;
  tone: BannerTone;
  ctaLabel: string;
  ctaTarget: BannerTarget | "";
  imageUrl: string;
  imageId: string;
  placement: BannerPlacement;
  audience: BannerAudience;
  priority: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
};

export const TITLE_MAX = 60;
export const BODY_MAX = 120;
export const CTA_MAX = 30;

export const EMPTY_DRAFT: BannerDraft = {
  title: "",
  body: "",
  art: "COINS",
  tone: "NAVY",
  ctaLabel: "",
  ctaTarget: "",
  imageUrl: "",
  imageId: "",
  placement: "STRIP",
  audience: "EVERYONE",
  priority: "50",
  active: true,
  startsAt: "",
  endsAt: "",
};

function toLocalInput(iso?: string): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toIso(local: string): string | undefined {
  return local ? new Date(local).toISOString() : undefined;
}

export function draftFrom(banner: Banner): BannerDraft {
  return {
    title: banner.title,
    body: banner.body,
    art: banner.art,
    tone: banner.tone,
    ctaLabel: banner.ctaLabel ?? "",
    ctaTarget: banner.ctaTarget ?? "",
    imageUrl: banner.imageId ? "" : banner.imageUrl ?? "",
    imageId: banner.imageId ?? "",
    placement: banner.placement,
    audience: banner.audience,
    priority: String(banner.priority),
    active: banner.active,
    startsAt: toLocalInput(banner.startsAt),
    endsAt: toLocalInput(banner.endsAt),
  };
}

export function draftProblem(draft: BannerDraft): string | null {
  if (!draft.title.trim() || !draft.body.trim()) {
    return "Give the banner a title and a line of copy.";
  }
  if (Boolean(draft.ctaLabel.trim()) !== Boolean(draft.ctaTarget)) {
    return "Pick both a button label and where it goes, or leave both empty.";
  }
  const priority = Number(draft.priority);
  if (!Number.isInteger(priority) || priority < 0 || priority > 1000) {
    return "Priority is a whole number from 0 to 1000.";
  }
  if (draft.placement === "HERO" && !draft.imageId) {
    return "A cover needs an uploaded image.";
  }
  if (draft.imageUrl && !draft.imageUrl.startsWith("https://")) {
    return "Image links must start with https://";
  }
  if (draft.startsAt && draft.endsAt && new Date(draft.endsAt) <= new Date(draft.startsAt)) {
    return "The end time must be after the start time.";
  }
  return null;
}

export function inputFrom(draft: BannerDraft): BannerInput {
  return {
    title: draft.title.trim(),
    body: draft.body.trim(),
    art: draft.art,
    tone: draft.tone,
    ctaLabel: draft.ctaLabel.trim() || undefined,
    ctaTarget: draft.ctaTarget || undefined,
    imageUrl: draft.imageId ? undefined : draft.imageUrl.trim() || undefined,
    imageId: draft.imageId || undefined,
    placement: draft.placement,
    audience: draft.audience,
    priority: Number(draft.priority),
    active: draft.active,
    startsAt: toIso(draft.startsAt),
    endsAt: toIso(draft.endsAt),
  };
}

export type BannerSchedule = "live" | "scheduled" | "ended" | "paused";

export function scheduleOf(banner: Banner, now: Date = new Date()): BannerSchedule {
  if (!banner.active) {
    return "paused";
  }
  if (banner.startsAt && new Date(banner.startsAt) > now) {
    return "scheduled";
  }
  if (banner.endsAt && new Date(banner.endsAt) <= now) {
    return "ended";
  }
  return "live";
}

export function imageSrc(serverPath: string): string {
  return serverPath.replace(/^\/api\/v1\//, `${API_BASE}/`);
}
