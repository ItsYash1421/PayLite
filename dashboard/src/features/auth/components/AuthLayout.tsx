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
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-12">
      <BrandMark />
      <section className="mt-8 w-full max-w-[25rem] rounded-card border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-[13px] text-fg-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </section>
      <div className="mt-6 text-center text-[13px] text-fg-muted">{footer}</div>
    </main>
  );
}
