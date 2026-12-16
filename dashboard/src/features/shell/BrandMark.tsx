export function BrandMark({ tagline = "for Business" }: { tagline?: string | false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="inline-flex size-8 items-center justify-center rounded-control bg-mark text-[15px] font-bold text-white">
        G
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-brand">GenzPay</span>
        {tagline && <span className="mt-1 text-[11px] font-medium text-fg-muted">{tagline}</span>}
      </span>
    </span>
  );
}
