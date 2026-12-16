import type { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div>
        {eyebrow && <p className="mb-1 text-sm font-semibold text-fg-muted">{eyebrow}</p>}
        <h1 className="font-display text-title font-bold sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-fg-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
