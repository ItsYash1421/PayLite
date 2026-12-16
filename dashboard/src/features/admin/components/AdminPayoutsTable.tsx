import { AmountText, DataTable, type Column } from "@/components/ui";
import { maskedAccount } from "@/features/business/labels";
import { PayoutStatusBadge } from "@/features/settlements/components/PayoutStatusBadge";
import { formatDateTime } from "@/lib/format";
import type { AdminPayout } from "../types";

const columns: Column<AdminPayout>[] = [
  {
    header: "Merchant",
    mobile: "primary",
    cell: (payout) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{payout.merchantName ?? "Unknown merchant"}</p>
        <p className="mt-0.5 truncate text-xs text-fg-muted">
          {payout.utr ? `UTR ${payout.utr}` : "Awaiting bank reference"} · {maskedAccount(payout.accountLast4)}
        </p>
      </div>
    ),
  },
  {
    header: "Requested",
    width: "11rem",
    cell: (payout) => <span className="text-[13px] text-fg-muted">{formatDateTime(payout.createdAt)}</span>,
  },
  { header: "Status", width: "8rem", cell: (payout) => <PayoutStatusBadge status={payout.status} /> },
  {
    header: "Amount",
    width: "8rem",
    align: "right",
    mobile: "trailing",
    cell: (payout) => <AmountText paise={payout.amountPaise} size="sm" />,
  },
];

export function AdminPayoutsTable({ payouts }: { payouts: AdminPayout[] }) {
  return <DataTable rows={payouts} columns={columns} rowKey={(payout) => payout.id} />;
}
