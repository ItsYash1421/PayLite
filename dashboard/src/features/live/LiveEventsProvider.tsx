"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useToast } from "@/components/ui";
import { paymentKeys } from "@/features/payments/hooks";
import { webhookKeys } from "@/features/webhooks/hooks";
import { formatPaise } from "@/lib/format";
import { connectMerchantStream } from "./stream";
import type { LiveStatus, PaymentChanged } from "./types";

const LiveStatusContext = createContext<LiveStatus>("connecting");

export function LiveEventsProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(
    () =>
      connectMerchantStream({
        onOpen: () => setStatus("live"),
        onDown: () => setStatus("offline"),
        onMessage: (message) => {
          if (message.event !== "payment") {
            return;
          }
          const change = JSON.parse(message.data) as PaymentChanged;
          queryClient.invalidateQueries({ queryKey: paymentKeys.all });
          queryClient.invalidateQueries({ queryKey: ["overview"] });
          queryClient.invalidateQueries({ queryKey: ["balance"] });
          queryClient.invalidateQueries({ queryKey: webhookKeys.deliveries });
          if (change.status === "SUCCEEDED" && change.refundedPaise === 0) {
            toast.show({
              tone: "success",
              title: `${formatPaise(change.amountPaise)} received`,
              description: change.description ?? "New wallet payment",
            });
          }
        },
      }),
    [queryClient, toast],
  );

  return <LiveStatusContext.Provider value={status}>{children}</LiveStatusContext.Provider>;
}

export function useLiveStatus(): LiveStatus {
  return useContext(LiveStatusContext);
}
