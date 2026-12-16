import { AmountText, DataTable, type Column } from "@/components/ui";
import { maskedAccount } from "@/features/business/labels";
import { formatDateTime } from "@/lib/format";
import type { Payout } from "../types";
import { PayoutStatusBadge } from "./PayoutStatusBadge";

const columns: Column<Payout>[] = [
  {
    header: "Reference",
    mobile: "primary",
    cell: (payout) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{payout.utr ? `UTR ${payout.utr}` : "Awaiting bank reference"}</p>
        <p className="mt-0.5 truncate text-xs text-fg-muted">
          To {payout.bankName ?? payout.ifsc} {maskedAccount(payout.accountLast4)}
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

export function PayoutsTable({ payouts }: { payouts: Payout[] }) {
  return <DataTable rows={payouts} columns={columns} rowKey={(payout) => payout.id} />;
}
