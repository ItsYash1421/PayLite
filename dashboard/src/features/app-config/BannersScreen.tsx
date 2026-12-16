"use client";

import { Megaphone, Plus } from "lucide-react";
import { useState } from "react";
import { Button, Card, EmptyState, QueryView, useToast } from "@/components/ui";
import { PageHeader } from "@/features/shell/PageHeader";
import { BannerRow } from "./components/BannerRow";
import { BannerSlotsCard } from "./components/BannerSlotsCard";
import { BannerSheet } from "./components/BannerSheet";
import { DeleteBannerSheet } from "./components/DeleteBannerSheet";
import { useBanners } from "./hooks";
import type { Banner } from "./types";

type Editing = { banner: Banner | null } | null;

export function BannersScreen() {
  const banners = useBanners();
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Banner | null>(null);

  return (
    <>
      <PageHeader
        description="Banners on the wallet app's Home screen. Changes reach phones without an app update."
        action={
          <Button onClick={() => setEditing({ banner: null })}>
            <Plus className="size-4" />
            New banner
          </Button>
        }
      />
      <BannerSlotsCard />
      <Card padded={false} className="mt-5">
        <QueryView
          query={banners}
          isEmpty={(items) => items.length === 0}
          empty={
            <EmptyState
              icon={<Megaphone className="size-5" />}
              title="No banners yet"
              description="Publish one to welcome new customers or point people to rewards."
            />
          }
        >
          {(items) => (
            <ul>
              {items.map((banner) => (
                <BannerRow
                  key={banner.id}
                  banner={banner}
                  onEdit={() => setEditing({ banner })}
                  onDelete={() => setDeleting(banner)}
                />
              ))}
            </ul>
          )}
        </QueryView>
      </Card>
      {editing && (
        <BannerSheet
          key={editing.banner?.id ?? "new"}
          banner={editing.banner}
          onClose={() => setEditing(null)}
          onSaved={(title) => {
            setEditing(null);
            toast.show({ title: `Saved "${title}"`, tone: "success" });
          }}
        />
      )}
      {deleting && (
        <DeleteBannerSheet
          banner={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(title) => {
            setDeleting(null);
            toast.show({ title: `Deleted "${title}"`, tone: "success" });
          }}
        />
      )}
    </>
  );
}
