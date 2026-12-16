"use client";

import { Button, Sheet } from "@/components/ui";
import { FormError } from "@/features/auth/components/FormError";
import { useDeleteBanner } from "../hooks";
import type { Banner } from "../types";

type DeleteBannerSheetProps = {
  banner: Banner;
  onClose: () => void;
  onDeleted: (title: string) => void;
};

export function DeleteBannerSheet({ banner, onClose, onDeleted }: DeleteBannerSheetProps) {
  const remove = useDeleteBanner();
  return (
    <Sheet
      open
      onClose={onClose}
      title="Delete this banner?"
      description={`"${banner.title}" leaves Home for everyone. To hide it for a while, pause it instead.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={() => remove.mutate(banner.id, { onSuccess: () => onDeleted(banner.title) })}
          >
            Delete banner
          </Button>
        </>
      }
    >
      <FormError error={remove.error} />
    </Sheet>
  );
}
