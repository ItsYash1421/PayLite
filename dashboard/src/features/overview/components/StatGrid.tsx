import { ChartNoAxesColumn, CircleCheck, RotateCcw, TrendingUp } from "lucide-react";
import { AmountText } from "@/components/ui";
import { formatPercent, plural } from "@/lib/format";
import type { MerchantOverview } from "../types";
import { StatCard } from "./StatCard";

type StatGridProps = {
  overview: MerchantOverview | undefined;
  loading: boolean;
};

export function StatGrid({ overview, loading }: StatGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        icon={<TrendingUp className="size-4" />}
        label="Gross volume"
        loading={loading}
        value={overview && <AmountText paise={overview.volumePaise} size="lg" />}
        hint={overview && plural(overview.capturedCount, "captured payment")}
      />
      <StatCard
        icon={<CircleCheck className="size-4" />}
        label="Success rate"
        loading={loading}
        value={overview && formatPercent(overview.successRate)}
        hint={overview && plural(overview.failedCount, "failed attempt")}
      />
      <StatCard
        icon={<RotateCcw className="size-4" />}
        label="Refunded"
        loading={loading}
        value={overview && <AmountText paise={overview.refundedPaise} size="lg" />}
        hint="Sent back to customer wallets"
      />
      <StatCard
        icon={<ChartNoAxesColumn className="size-4" />}
        label="Net earnings"
        loading={loading}
        value={overview && <AmountText paise={overview.netPaise} size="lg" />}
        hint={overview && <>After refunds and <AmountText paise={overview.feesPaise} size="sm" /> in fees</>}
      />
    </div>
  );
}
