"use client";

import { Inbox } from "lucide-react";
import { useState } from "react";
import { CardHeader, EmptyState, PagedCard, SegmentedControl } from "@/components/ui";
import { useMe } from "@/features/auth/hooks";
import { isMerchantAdmin } from "@/features/auth/types";
import { useListParams } from "@/lib/use-list-params";
import { DELIVERY_PAGE_SIZE } from "./api";
import { DeliveriesTable } from "./components/DeliveriesTable";
import { DeliverySheet } from "./components/DeliverySheet";
import { EndpointsCard } from "./components/EndpointsCard";
import { useDeliveries } from "./hooks";
import { DELIVERY_FILTERS, parseDeliveryFilter, type DeliveryFilter } from "./labels";

export function WebhooksScreen() {
  const me = useMe();
  const canManage = isMerchantAdmin(me.data);
  const { filter: status, page, navigate } = useListParams<DeliveryFilter>(parseDeliveryFilter, "ALL");
  const deliveries = useDeliveries(status, page);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <EndpointsCard canManage={canManage} />
      <PagedCard
        label="Webhook deliveries"
        query={deliveries}
        pageSize={DELIVERY_PAGE_SIZE}
        onPageChange={(next) => navigate(status, next)}
        header={
          <CardHeader
            title="Deliveries"
            subtitle="Failed sends are retried after 1 min, 5 min, 30 min, 2 h and 12 h"
            className="mb-0 flex-wrap border-b border-line px-5 py-4"
            action={
              <SegmentedControl
                label="Filter by status"
                options={DELIVERY_FILTERS}
                value={status}
                onChange={(next) => navigate(next, 0)}
              />
            }
          />
        }
        empty={
          <EmptyState
            icon={<Inbox className="size-5" />}
            title={status === "ALL" ? "Nothing sent yet" : "No deliveries here"}
            description="Each event sent to your endpoints shows up here with every attempt and your server's answer."
          />
        }
      >
        {(items) => <DeliveriesTable deliveries={items} onSelect={(delivery) => setSelected(delivery.id)} />}
      </PagedCard>
      {selected && <DeliverySheet deliveryId={selected} canRetry={canManage} onClose={() => setSelected(null)} />}
    </div>
  );
}
