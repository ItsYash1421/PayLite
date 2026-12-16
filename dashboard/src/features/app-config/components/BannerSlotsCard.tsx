"use client";

import { Card, CardHeader, QueryView, SegmentedControl, Select, Skeleton, useToast } from "@/components/ui";
import { errorMessage } from "@/lib/api-client";
import { useBannerSlots, useSetBannerSlot } from "../hooks";
import { AUTO_ADVANCE_OPTIONS, LAYOUT_OPTIONS, MAX_BANNER_OPTIONS, SLOT_COPY } from "../options";
import type { BannerSlot, BannerSlotInput } from "../types";

function summaryOf(slot: BannerSlotInput): string {
  if (slot.layout === "SINGLE") {
    return "shows one banner";
  }
  const timing = slot.autoAdvanceSeconds === 0 ? "swipe only" : `moves every ${slot.autoAdvanceSeconds} s`;
  return `shows up to ${slot.maxBanners}, ${timing}`;
}

function SlotRow({ slot }: { slot: BannerSlot }) {
  const save = useSetBannerSlot();
  const toast = useToast();
  const copy = SLOT_COPY[slot.placement];
  const carousel = slot.layout === "CAROUSEL";

  function change(next: Partial<BannerSlotInput>) {
    const input = { layout: slot.layout, autoAdvanceSeconds: slot.autoAdvanceSeconds, maxBanners: slot.maxBanners, ...next };
    save.mutate(
      { placement: slot.placement, input },
      {
        onSuccess: (saved) => toast.show({ title: `${copy.title} ${summaryOf(saved)}`, tone: "success" }),
        onError: (error) => toast.show({ title: errorMessage(error), tone: "error" }),
      },
    );
  }

  return (
    <li
      role="group"
      aria-label={copy.title}
      aria-busy={save.isPending}
      className="grid gap-3 border-t border-line px-5 py-4 md:grid-cols-[minmax(0,1fr)_auto_10rem_10rem] md:items-end"
    >
      <div className="min-w-0 self-center">
        <p className="text-sm font-semibold">{copy.title}</p>
        <p className="text-[13px] text-fg-muted">{copy.description}</p>
      </div>
      <SegmentedControl
        label={`${copy.title} layout`}
        options={LAYOUT_OPTIONS}
        value={slot.layout}
        onChange={(layout) => layout !== slot.layout && change({ layout })}
        className="self-center"
      />
      <Select
        label="Auto-advance"
        options={AUTO_ADVANCE_OPTIONS}
        value={String(slot.autoAdvanceSeconds)}
        disabled={!carousel || save.isPending}
        onChange={(event) => change({ autoAdvanceSeconds: Number(event.target.value) })}
      />
      <Select
        label="Banners"
        options={MAX_BANNER_OPTIONS}
        value={String(slot.maxBanners)}
        disabled={!carousel || save.isPending}
        onChange={(event) => change({ maxBanners: Number(event.target.value) })}
      />
    </li>
  );
}

export function BannerSlotsCard() {
  const slots = useBannerSlots();
  return (
    <Card padded={false}>
      <CardHeader
        title="Layout on Home"
        subtitle="Show one banner or a carousel in each place. Phones pick it up on their next refresh."
        className="mb-3 px-5 pt-4"
      />
      <QueryView query={slots} loading={<Skeleton className="m-5 h-24" />}>
        {(items) => (
          <ul>
            {items.map((slot) => (
              <SlotRow key={slot.placement} slot={slot} />
            ))}
          </ul>
        )}
      </QueryView>
    </Card>
  );
}
