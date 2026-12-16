import { CircleCheck, CircleX } from "lucide-react";
import { cn } from "@/lib/cn";
import type { KycCheck } from "../types";

export function CheckList({ checks }: { checks: KycCheck[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {checks.map((check) => (
        <li key={check.label} className="flex items-center gap-2.5 text-[13px]">
          {check.passed ? (
            <CircleCheck aria-hidden className="size-4.5 shrink-0 text-success" />
          ) : (
            <CircleX aria-hidden className="size-4.5 shrink-0 text-danger" />
          )}
          <span className={cn(!check.passed && "text-danger")}>{check.label}</span>
          <span className="sr-only">{check.passed ? "passed" : "failed"}</span>
        </li>
      ))}
    </ul>
  );
}
