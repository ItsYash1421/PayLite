import type { ReactNode } from "react";
import { BrandMark } from "@/features/shell/BrandMark";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden glow p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <BrandMark inverted />
        <div className="max-w-md animate-rise">
          <p className="text-sm font-semibold tracking-[0.2em] text-white/70 uppercase">Merchant dashboard</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] font-bold tracking-tight">
            Every rupee, live and accounted for.
          </h1>
          <p className="mt-5 text-lg text-white/75">
            Watch payments land in real time, refund in two taps, and trust a ledger that always sums to zero.
          </p>
        </div>
        <div className="flex gap-8 text-sm text-white/70">
          <span>Double-entry ledger</span>
          <span>Idempotent APIs</span>
          <span>Live updates</span>
        </div>
        <div aria-hidden className="absolute -right-24 -bottom-24 size-96 rounded-full bg-white/10 blur-3xl" />
      </section>
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm animate-rise">
          <div className="mb-10 lg:hidden">
            <BrandMark />
          </div>
          <h2 className="font-display text-title font-bold">{title}</h2>
          <p className="mt-2 text-sm text-fg-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 text-center text-sm text-fg-muted">{footer}</div>
        </div>
      </section>
    </main>
  );
}
