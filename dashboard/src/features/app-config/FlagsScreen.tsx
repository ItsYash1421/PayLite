"use client";

import { SlidersHorizontal } from "lucide-react";
import { Card, EmptyState, QueryView, Switch, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/features/shell/PageHeader";
import { useFlags, useSetFlag } from "./hooks";
import { FLAG_LABELS } from "./options";

export function FlagsScreen() {
  const flags = useFlags();
  const setFlag = useSetFlag();
  const toast = useToast();

  return (
    <>
      <PageHeader description="Turn wallet app features on or off. Payments and top-ups are also refused on the server when off." />
      <Card padded={false}>
        <QueryView
          query={flags}
          isEmpty={(items) => items.length === 0}
          empty={<EmptyState icon={<SlidersHorizontal className="size-5" />} title="No feature flags" />}
        >
          {(items) => (
            <ul>
              {items.map((flag) => {
                const pending = setFlag.isPending && setFlag.variables?.key === flag.key;
                return (
                  <li
                    key={flag.key}
                    className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{FLAG_LABELS[flag.key]}</p>
                      <p className="mt-0.5 text-[13px] text-fg-muted">{flag.description}</p>
                      <p className="mt-1 font-mono text-[11px] text-fg-muted">
                        {flag.key} · updated {formatDateTime(flag.updatedAt)}
                      </p>
                    </div>
                    <Switch
                      checked={pending ? Boolean(setFlag.variables?.enabled) : flag.enabled}
                      label={FLAG_LABELS[flag.key]}
                      disabled={setFlag.isPending}
                      onChange={(enabled) =>
                        setFlag.mutate(
                          { key: flag.key, enabled },
                          {
                            onSuccess: () =>
                              toast.show({
                                title: `${FLAG_LABELS[flag.key]} is ${enabled ? "on" : "off"}`,
                                tone: "success",
                              }),
                            onError: (error) => toast.show({ title: errorMessage(error), tone: "error" }),
                          },
                        )
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </QueryView>
      </Card>
    </>
  );
}
