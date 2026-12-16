import { Badge } from "@/components/ui";
import { RUN_STATUS } from "../labels";
import type { RunStatus } from "../types";

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const { label, tone } = RUN_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}
