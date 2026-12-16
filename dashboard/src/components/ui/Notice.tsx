import { CircleAlert, Clock, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type NoticeTone = "info" | "warning" | "danger" | "pending";

const tones: Record<NoticeTone, { box: string; icon: ReactNode }> = {
  info: { box: "bg-info-soft text-info", icon: <Info className="size-4.5" /> },
  warning: { box: "bg-warning-soft text-warning", icon: <TriangleAlert className="size-4.5" /> },
  danger: { box: "bg-danger-soft text-danger", icon: <CircleAlert className="size-4.5" /> },
  pending: { box: "bg-accent-soft text-accent-strong", icon: <Clock className="size-4.5" /> },
};

type NoticeProps = {
  tone: NoticeTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function Notice({ tone, title, children, action, className }: NoticeProps) {
  const { box, icon } = tones[tone];
  return (
    <div role="status" className={cn("flex flex-wrap items-start gap-3 rounded-card px-5 py-3.5", box, className)}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[13px] opacity-90">{children}</div>}
      </div>
      {action}
    </div>
  );
}
