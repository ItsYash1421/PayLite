import { AmountText, StatStrip, StatTile } from "@/components/ui";
import { formatPercent, plural } from "@/lib/format";
import type { MerchantOverview } from "../types";

type StatGridProps = {
  overview: MerchantOverview | undefined;
  loading: boolean;
};

export function StatGrid({ overview, loading }: StatGridProps) {
  return (
    <StatStrip>
      <StatTile
        label="Collections"
        loading={loading}
        value={overview && <AmountText paise={overview.volumePaise} size="lg" />}
        hint={overview && plural(overview.capturedCount, "payment")}
      />
      <StatTile
        label="Success rate"
        loading={loading}
        value={overview && formatPercent(overview.successRate)}
        hint={overview && plural(overview.failedCount, "failed attempt")}
      />
      <StatTile
        label="Refunds"
        loading={loading}
        value={overview && <AmountText paise={overview.refundedPaise} size="lg" />}
        hint="Sent back to customer wallets"
      />
      <StatTile
        label="Net earnings"
        loading={loading}
        value={overview && <AmountText paise={overview.netPaise} size="lg" />}
        hint={overview && <>After <AmountText paise={overview.feesPaise} size="sm" className="text-xs font-medium" /> fees</>}
      />
    </StatStrip>
  );
}
