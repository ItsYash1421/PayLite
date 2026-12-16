import { CircleAlert, RotateCw } from "lucide-react";
import { errorMessage } from "@/lib/api-client";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";

type ErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
  className?: string;
};

export function ErrorState({ error, onRetry, className }: ErrorStateProps) {
  return (
    <EmptyState
      tone="danger"
      icon={<CircleAlert className="size-6" />}
      title="Couldn't load this"
      description={errorMessage(error)}
      className={className}
      action={
        onRetry && (
          <Button variant="secondary" size="sm" icon={<RotateCw className="size-4" />} onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}
