import Image from "next/image";
import { cn } from "@/lib/cn";
import type { BannerPlacement } from "../types";

const FRAMES: Record<BannerPlacement, { ratio: string; width: string; label: string }> = {
  HERO: { ratio: "375 / 460", width: "w-[220px]", label: "Cover" },
  STRIP: { ratio: "343 / 120", width: "w-full max-w-[22rem]", label: "Strip" },
};

type BannerImageFrameProps = {
  src: string;
  alt: string;
  placement: BannerPlacement;
  className?: string;
};

export function BannerImageFrame({ src, alt, placement, className }: BannerImageFrameProps) {
  const frame = FRAMES[placement];
  return (
    <div
      className={cn("relative overflow-hidden rounded-card border border-line bg-mark", frame.width, className)}
      style={{ aspectRatio: frame.ratio }}
    >
      <Image src={src} alt={alt} fill unoptimized sizes="22rem" className="object-cover" />
    </div>
  );
}
