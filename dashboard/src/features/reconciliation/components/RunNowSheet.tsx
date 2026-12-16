"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { displayDay } from "@/lib/format";
import { useStartRun } from "../hooks";

type RunNowSheetProps = {
  open: boolean;
  onClose: () => void;
};

export function RunNowSheet({ open, onClose }: RunNowSheetProps) {
  const today = displayDay();
  const [day, setDay] = useState(() => displayDay(1));
  const start = useStartRun();
  const router = useRouter();
  const valid = day !== "" && day <= today;

  function close() {
    start.reset();
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid) {
      return;
    }
    start.mutate(day, {
      onSuccess: (detail) => {
        close();
        router.push(`/admin/reconciliation/${detail.run.id}`);
      },
    });
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Run reconciliation"
      description="Checks every payment, refund and payout of one day against the ledger and the payment gateway."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="run-form" loading={start.isPending} disabled={!valid}>
            Start run
          </Button>
        </>
      }
    >
      <form id="run-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          label="Day"
          type="date"
          max={today}
          value={day}
          onChange={(event) => setDay(event.target.value)}
          error={day > today ? "Pick today or an earlier day" : undefined}
          hint="Days run from midnight to midnight India time. The nightly run checks yesterday at 00:30."
        />
        <FormError error={start.error} />
      </form>
    </Sheet>
  );
}
