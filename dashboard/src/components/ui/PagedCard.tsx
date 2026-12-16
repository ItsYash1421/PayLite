import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { isEmptyPage, type Page } from "@/lib/page";
import { Card } from "./Card";
import { Pagination } from "./Pagination";
import { QueryView } from "./QueryView";

type PagedCardProps<T> = {
  label: string;
  query: UseQueryResult<Page<T>>;
  pageSize: number;
  onPageChange: (page: number) => void;
  empty: ReactNode;
  header?: ReactNode;
  children: (items: T[]) => ReactNode;
};

export function PagedCard<T>({ label, query, pageSize, onPageChange, empty, header, children }: PagedCardProps<T>) {
  return (
    <Card role="region" aria-label={label} padded={false} className="overflow-hidden">
      {header}
      <QueryView query={query} isEmpty={isEmptyPage} empty={empty}>
        {(data) => (
          <div className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}>
            {children(data.items)}
            <Pagination
              page={data.page}
              pageSize={pageSize}
              totalPages={data.totalPages}
              totalItems={data.totalItems}
              onPageChange={onPageChange}
            />
          </div>
        )}
      </QueryView>
    </Card>
  );
}
