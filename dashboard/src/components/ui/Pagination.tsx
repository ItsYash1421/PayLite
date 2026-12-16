import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatCount } from "@/lib/format";
import { Button } from "./Button";

type PaginationProps = {
  page: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
};

export function Pagination({ page, pageSize, totalPages, totalItems, onPageChange }: PaginationProps) {
  const first = totalItems === 0 ? 0 : page * pageSize + 1;
  const last = Math.min(totalItems, (page + 1) * pageSize);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 border-t border-line px-5 py-3">
      <p className="text-[13px] text-fg-muted">
        Showing {formatCount(first)}–{formatCount(last)} of {formatCount(totalItems)}
      </p>
      {totalPages > 1 && (
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page === 0}
            onClick={() => onPageChange(page - 1)}
            icon={<ChevronLeft className="size-4" />}
          >
            Previous
          </Button>
          <Button variant="secondary" size="sm" disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </nav>
  );
}
