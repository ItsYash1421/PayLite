import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Column<T> = {
  header: string;
  width?: string;
  align?: "right";
  mobile?: "primary" | "trailing";
  cell: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  href?: (row: T) => string;
  onSelect?: (row: T) => void;
  header?: boolean;
};

export const TABLE_HEADER_CLASS =
  "border-b border-line bg-bg px-5 py-2.5 text-[11px] font-semibold tracking-wide text-fg-muted uppercase";

const GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-(--table-columns)";

function template<T>(columns: Column<T>[]): CSSProperties {
  return { "--table-columns": columns.map((column) => column.width ?? "minmax(0,1fr)").join(" ") } as CSSProperties;
}

function cellClass<T>(column: Column<T>): string {
  return cn(column.align === "right" && "text-right justify-self-end", !column.mobile && "hidden md:block");
}

export function DataTable<T>({ rows, columns, rowKey, href, onSelect, header = true }: DataTableProps<T>) {
  const style = template(columns);
  return (
    <div>
      {header && (
        <div aria-hidden style={style} className={cn(GRID, TABLE_HEADER_CLASS, "hidden md:grid")}>
          {columns.map((column) => (
            <span key={column.header} className={cn(column.align === "right" && "text-right")}>
              {column.header}
            </span>
          ))}
        </div>
      )}
      <ul>
        {rows.map((row) => {
          const cells = columns.map((column) => (
            <div key={column.header} className={cellClass(column)}>
              {column.cell(row)}
            </div>
          ));
          const rowClass = cn(GRID, "px-5 py-3");
          const target = href?.(row);
          return (
            <li key={rowKey(row)} className="border-b border-line last:border-b-0">
              {target ? (
                <Link href={target} style={style} className={cn(rowClass, "transition-colors hover:bg-surface-2")}>
                  {cells}
                </Link>
              ) : onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(row)}
                  style={style}
                  className={cn(rowClass, "w-full text-left transition-colors hover:bg-surface-2")}
                >
                  {cells}
                </button>
              ) : (
                <div style={style} className={rowClass}>
                  {cells}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
