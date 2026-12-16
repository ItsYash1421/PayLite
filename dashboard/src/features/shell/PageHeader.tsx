import type { ReactNode } from "react";

type PageHeaderProps = {
  description?: ReactNode;
  action?: ReactNode;
};

export function PageHeader({ description, action }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {description && <p className="text-sm text-fg-muted">{description}</p>}
      {action}
    </div>
  );
}
