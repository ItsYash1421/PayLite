import { DataTable, type Column } from "@/components/ui";
import { BusinessStatusBadge } from "@/features/business/components/BusinessStatusBadge";
import { BUSINESS_TYPES, labelOf } from "@/features/business/labels";
import { formatDateTime } from "@/lib/format";
import type { AdminMerchantSummary } from "../types";

const columns: Column<AdminMerchantSummary>[] = [
  {
    header: "Business",
    mobile: "primary",
    cell: (merchant) => (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{merchant.name}</p>
        <p className="mt-0.5 truncate text-xs text-fg-muted">
          {[merchant.ownerName, merchant.ownerEmail].filter(Boolean).join(" · ")}
        </p>
      </div>
    ),
  },
  {
    header: "Type",
    width: "9rem",
    cell: (merchant) => (
      <span className="text-[13px] text-fg-muted">{labelOf(BUSINESS_TYPES, merchant.businessType) ?? "—"}</span>
    ),
  },
  {
    header: "Submitted",
    width: "10.5rem",
    cell: (merchant) => (
      <span className="text-[13px] text-fg-muted">
        {merchant.kycSubmittedAt ? formatDateTime(merchant.kycSubmittedAt) : "Not yet"}
      </span>
    ),
  },
  {
    header: "Status",
    width: "8.5rem",
    align: "right",
    mobile: "trailing",
    cell: (merchant) => <BusinessStatusBadge status={merchant.status} />,
  },
];

export function MerchantsTable({ merchants }: { merchants: AdminMerchantSummary[] }) {
  return (
    <DataTable
      rows={merchants}
      columns={columns}
      rowKey={(merchant) => merchant.id}
      href={(merchant) => `/admin/merchants/${merchant.id}`}
    />
  );
}
