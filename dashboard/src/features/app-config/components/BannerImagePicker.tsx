"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { Check, ImagePlus } from "lucide-react";
import { Button, Notice, Skeleton } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { cn } from "@/lib/cn";
import { imageSrc } from "../banner-form";
import { useBannerImages, useUploadBannerImage } from "../hooks";

const MAX_BYTES = 1024 * 1024;
const ACCEPTED = ["image/png", "image/jpeg"];
const NAME_MAX = 80;

function nameOf(file: File): string {
  const base = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return (base || "Banner image").slice(0, NAME_MAX);
}

function fileProblem(file: File): string | null {
  if (!ACCEPTED.includes(file.type)) {
    return "Upload a PNG or JPEG.";
  }
  if (file.size > MAX_BYTES) {
    return "Keep images under 1 MB.";
  }
  return null;
}

type BannerImagePickerProps = {
  selectedId: string;
  onSelect: (imageId: string) => void;
};

export function BannerImagePicker({ selectedId, onSelect }: BannerImagePickerProps) {
  const images = useBannerImages();
  const upload = useUploadBannerImage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    const reason = fileProblem(file);
    setProblem(reason);
    if (reason) {
      return;
    }
    upload.mutate({ name: nameOf(file), file }, { onSuccess: (image) => onSelect(image.id) });
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-sm font-medium">Creative</legend>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={upload.isPending}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlus className="size-4" />
          Upload image
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPTED.join(",")}
          className="sr-only"
          aria-label="Upload banner image"
          onChange={choose}
        />
      </div>
      <p className="text-xs text-fg-muted">PNG or JPEG under 1 MB. Covers are 1125 × 1380, strips 1029 × 360.</p>
      {images.isPending && <Skeleton className="h-20 w-full" />}
      {images.isError && <Notice tone="danger" title="Could not load the image library." />}
      {images.data && (
        <ul className="grid grid-cols-4 gap-2" aria-label="Image library">
          {images.data.map((image) => {
            const selected = image.id === selectedId;
            return (
              <li key={image.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={image.name}
                  title={image.name}
                  onClick={() => onSelect(selected ? "" : image.id)}
                  className={cn(
                    "relative block aspect-square w-full overflow-hidden rounded-control border bg-mark",
                    selected ? "border-accent ring-2 ring-accent" : "border-line hover:border-fg-muted",
                  )}
                >
                  <Image src={imageSrc(image.url)} alt="" fill unoptimized sizes="6rem" className="object-cover" />
                  {selected && (
                    <span className="absolute right-1 top-1 inline-flex size-5 items-center justify-center rounded-full bg-accent text-on-accent">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {images.data?.length === 0 && <p className="text-xs text-fg-muted">No images yet. Upload the first one.</p>}
      {problem && <Notice tone="danger" title={problem} />}
      <FormError error={upload.error} />
    </fieldset>
  );
}
