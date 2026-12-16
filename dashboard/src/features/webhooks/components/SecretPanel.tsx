import { CopyButton } from "@/components/ui";

export function SecretPanel({ secret }: { secret: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p
        data-testid="webhook-secret"
        className="rounded-control border border-line bg-surface-2 px-3.5 py-2.5 font-mono text-xs break-all"
      >
        {secret}
      </p>
      <div>
        <CopyButton value={secret} label="Copy secret" variant="primary" />
      </div>
      <p className="text-xs text-fg-muted">
        Use it to check the GenzPay-Signature header on every request. For your security we only show it once.
      </p>
    </div>
  );
}
