"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { AmountText, Badge, Button, EmptyState, useToast } from "@/components/ui";
import { ReasonSheet } from "@/features/admin/components/ReasonSheet";
import { formatDateTime } from "@/lib/format";
import { useResolveMismatch } from "../hooks";
import { MISMATCH_KIND, isOpen, openFirst } from "../labels";
import type { Mismatch } from "../types";

function Amounts({ mismatch }: { mismatch: Mismatch }) {
  if (mismatch.expectedPaise === undefined && mismatch.actualPaise === undefined) {
    return null;
  }
  return (
    <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-fg-muted">
      {mismatch.expectedPaise !== undefined && (
        <span>
          Expected <AmountText paise={mismatch.expectedPaise} size="sm" className="font-semibold text-fg" />
        </span>
      )}
      {mismatch.actualPaise !== undefined && (
        <span>
          Found <AmountText paise={mismatch.actualPaise} size="sm" className="font-semibold text-fg" />
        </span>
      )}
    </p>
  );
}

function MismatchRow({ mismatch, onResolve }: { mismatch: Mismatch; onResolve: () => void }) {
  const open = isOpen(mismatch);
  return (
    <li className="flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">{MISMATCH_KIND[mismatch.kind]}</p>
          <Badge tone={open ? "danger" : "success"} dot>
            {open ? "Open" : "Resolved"}
          </Badge>
        </div>
        <p className="mt-1 truncate font-mono text-xs text-fg-muted">{mismatch.reference}</p>
        <p className="mt-1 text-[13px]">{mismatch.detail}</p>
        <Amounts mismatch={mismatch} />
        {!open && (
          <p className="mt-2 rounded-control bg-surface-2 px-3 py-2 text-xs text-fg-muted">
            {mismatch.resolvedBy ?? "An admin"} on {mismatch.resolvedAt && formatDateTime(mismatch.resolvedAt)}:{" "}
            <span className="text-fg">{mismatch.resolutionNote}</span>
          </p>
        )}
      </div>
      {open && (
        <Button variant="secondary" size="sm" onClick={onResolve}>
          Mark resolved
        </Button>
      )}
    </li>
  );
}

export function MismatchList({ mismatches }: { mismatches: Mismatch[] }) {
  const [resolving, setResolving] = useState<Mismatch | null>(null);
  const resolve = useResolveMismatch();
  const toast = useToast();

  function close() {
    resolve.reset();
    setResolving(null);
  }

  if (mismatches.length === 0) {
    return (
      <EmptyState
        icon={<CircleCheck className="size-5" />}
        title="Everything matched"
        description="Every record of this day has a balanced journal with the same amount, and the gateway agrees."
      />
    );
  }

  return (
    <>
      <ul>
        {openFirst(mismatches).map((mismatch) => (
          <MismatchRow key={mismatch.id} mismatch={mismatch} onResolve={() => setResolving(mismatch)} />
        ))}
      </ul>
      {resolving && (
        <ReasonSheet
          open
          title="Mark as resolved"
          description={`${MISMATCH_KIND[resolving.kind]} · ${resolving.reference}`}
          confirmLabel="Mark resolved"
          fieldLabel="Note"
          tone="primary"
          placeholder="What you found and what was done, e.g. gateway capture confirmed by support"
          pending={resolve.isPending}
          error={resolve.error}
          onClose={close}
          onConfirm={(note) =>
            resolve.mutate(
              { id: resolving.id, note },
              {
                onSuccess: () => {
                  toast.show({ tone: "success", title: "Mismatch resolved" });
                  close();
                },
              },
            )
          }
        />
      )}
    </>
  );
}
