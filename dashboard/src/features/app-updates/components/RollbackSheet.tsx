"use client";

import { Button, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { useRollBackRelease } from "../hooks";
import { releaseName } from "../labels";
import type { AppRelease } from "../types";

type RollbackSheetProps = {
  release: AppRelease;
  onClose: () => void;
  onRolledBack: (release: AppRelease) => void;
};

export function RollbackSheet({ release, onClose, onRolledBack }: RollbackSheetProps) {
  const rollBack = useRollBackRelease();
  return (
    <Sheet
      open
      onClose={onClose}
      title={`Roll back ${releaseName(release)}?`}
      description="Phones stop getting it. Phones that already have it move to the previous live update, or the app's built-in screens if there is none, the next time they open GenzPay."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it live
          </Button>
          <Button
            variant="danger"
            loading={rollBack.isPending}
            onClick={() => rollBack.mutate(release.id, { onSuccess: onRolledBack })}
          >
            Roll back
          </Button>
        </>
      }
    >
      <FormError error={rollBack.error} />
    </Sheet>
  );
}
