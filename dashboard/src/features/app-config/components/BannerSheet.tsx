"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Notice, Select, Sheet, Switch } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import {
  BODY_MAX,
  CTA_MAX,
  EMPTY_DRAFT,
  TITLE_MAX,
  draftFrom,
  draftProblem,
  imageSrc,
  inputFrom,
  type BannerDraft,
} from "../banner-form";
import { useBannerImages, useSaveBanner } from "../hooks";
import { ART_OPTIONS, AUDIENCE_OPTIONS, PLACEMENT_OPTIONS, TARGET_OPTIONS, TONE_OPTIONS } from "../options";
import type { Banner } from "../types";
import { BannerImageFrame } from "./BannerImageFrame";
import { BannerImagePicker } from "./BannerImagePicker";
import { BannerPreview } from "./BannerPreview";

type BannerSheetProps = {
  banner: Banner | null;
  onClose: () => void;
  onSaved: (title: string) => void;
};

export function BannerSheet({ banner, onClose, onSaved }: BannerSheetProps) {
  const [draft, setDraft] = useState<BannerDraft>(banner ? draftFrom(banner) : EMPTY_DRAFT);
  const [touched, setTouched] = useState(false);
  const save = useSaveBanner(banner?.id);
  const images = useBannerImages();
  const problem = draftProblem(draft);
  const picked = images.data?.find((image) => image.id === draft.imageId);

  function update<K extends keyof BannerDraft>(key: K, value: BannerDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (problem) {
      return;
    }
    save.mutate(inputFrom(draft), { onSuccess: (saved) => onSaved(saved.title) });
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={banner ? "Edit banner" : "New home banner"}
      description="Customers see it on Home the next time the app loads its config."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="banner-form" loading={save.isPending}>
            {banner ? "Save changes" : "Publish banner"}
          </Button>
        </>
      }
    >
      <form id="banner-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {picked ? (
          <BannerImageFrame
            src={imageSrc(picked.url)}
            alt={draft.title || picked.name}
            placement={draft.placement}
            className="mx-auto"
          />
        ) : (
          <BannerPreview
            title={draft.title}
            body={draft.body}
            art={draft.art}
            tone={draft.tone}
            ctaLabel={draft.ctaTarget ? draft.ctaLabel : undefined}
          />
        )}
        <Select
          label="Placement"
          options={PLACEMENT_OPTIONS}
          value={draft.placement}
          onChange={(event) => update("placement", event.target.value as BannerDraft["placement"])}
        />
        <BannerImagePicker selectedId={draft.imageId} onSelect={(imageId) => update("imageId", imageId)} />
        <Input
          label="Title"
          value={draft.title}
          maxLength={TITLE_MAX}
          placeholder="Coins on every payment"
          onChange={(event) => update("title", event.target.value)}
          autoFocus
        />
        <Input
          label="Copy"
          value={draft.body}
          maxLength={BODY_MAX}
          placeholder="Reveal a reward card after each payment"
          hint={`${draft.body.length}/${BODY_MAX}`}
          onChange={(event) => update("body", event.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Fallback artwork"
            options={ART_OPTIONS}
            value={draft.art}
            onChange={(event) => update("art", event.target.value as BannerDraft["art"])}
          />
          <Select
            label="Colour"
            options={TONE_OPTIONS}
            value={draft.tone}
            onChange={(event) => update("tone", event.target.value as BannerDraft["tone"])}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Button opens"
            options={TARGET_OPTIONS}
            value={draft.ctaTarget}
            onChange={(event) => update("ctaTarget", event.target.value as BannerDraft["ctaTarget"])}
          />
          <Input
            label="Button label"
            value={draft.ctaLabel}
            maxLength={CTA_MAX}
            placeholder="See rewards"
            disabled={!draft.ctaTarget}
            onChange={(event) => update("ctaLabel", event.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Who sees it"
            options={AUDIENCE_OPTIONS}
            value={draft.audience}
            onChange={(event) => update("audience", event.target.value as BannerDraft["audience"])}
          />
          <Input
            label="Priority"
            inputMode="numeric"
            value={draft.priority}
            hint="Higher shows first"
            onChange={(event) => update("priority", event.target.value.replace(/\D/g, ""))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Starts"
            type="datetime-local"
            value={draft.startsAt}
            onChange={(event) => update("startsAt", event.target.value)}
          />
          <Input
            label="Ends"
            type="datetime-local"
            value={draft.endsAt}
            onChange={(event) => update("endsAt", event.target.value)}
          />
        </div>
        {draft.placement === "STRIP" && !draft.imageId && (
          <Input
            label="Image link (optional)"
            value={draft.imageUrl}
            placeholder="https://…"
            hint="Or link a hosted image instead of uploading one"
            onChange={(event) => update("imageUrl", event.target.value)}
          />
        )}
        <label className="flex items-center justify-between gap-4 rounded-control border border-line px-3.5 py-3">
          <span>
            <span className="block text-sm font-medium">Show on Home</span>
            <span className="block text-xs text-fg-muted">Turn off to pause without deleting it</span>
          </span>
          <Switch checked={draft.active} label="Show on Home" onChange={(next) => update("active", next)} />
        </label>
        {touched && problem && <Notice tone="danger" title={problem} />}
        <FormError error={save.error} />
      </form>
    </Sheet>
  );
}
