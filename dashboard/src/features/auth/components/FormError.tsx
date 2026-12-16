import { CircleAlert } from "lucide-react";
import { errorMessage } from "@/lib/api-client";

export function FormError({ error }: { error: unknown }) {
  if (!error) {
    return null;
  }
  return (
    <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      {errorMessage(error)}
    </p>
  );
}
