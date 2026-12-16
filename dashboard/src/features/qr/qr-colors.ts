import { cssVar } from "@/lib/css-var";

export type QrColors = {
  ink: string;
  paper: string;
  band: string;
  bandText: string;
  bandMuted: string;
  chip: string;
  chipText: string;
};

export function qrColors(): QrColors {
  return {
    ink: cssVar("--gp-qr-ink"),
    paper: cssVar("--gp-qr-paper"),
    band: cssVar("--gp-qr-band"),
    bandText: cssVar("--gp-qr-band-text"),
    bandMuted: cssVar("--gp-qr-band-muted"),
    chip: cssVar("--gp-qr-chip"),
    chipText: cssVar("--gp-qr-chip-text"),
  };
}
