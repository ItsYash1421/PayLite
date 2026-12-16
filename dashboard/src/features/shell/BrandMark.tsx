export function BrandGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" className={className}>
      <rect width="240" height="240" rx="53" className="fill-mark" />
      <g transform="translate(-3 0)" fill="none" strokeLinecap="round">
        <path d="M158.4 80.2A55.3 55.3 0 1 0 175 125.8" strokeWidth="28" className="stroke-on-mark" />
        <path d="M182 118.6H128.4" strokeWidth="26.3" className="stroke-accent" />
      </g>
    </svg>
  );
}

export function BrandMark({ tagline = "for Business" }: { tagline?: string | false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandGlyph className="size-8" />
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-brand">GenzPay</span>
        {tagline && <span className="mt-1 text-[11px] font-medium text-fg-muted">{tagline}</span>}
      </span>
    </span>
  );
}
