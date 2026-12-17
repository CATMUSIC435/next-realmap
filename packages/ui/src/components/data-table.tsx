"use client";

import { useState, type ReactNode } from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type CellData,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
  type TableFeatures,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { cn } from "@dxmd/shared/utils";

declare module "@tanstack/table-core" {
  interface ColumnMeta<
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    in out TFeatures extends TableFeatures,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    in out TData extends RowData,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    TValue extends CellData = CellData,
  > {
    headerClassName?: string;
    cellClassName?: string;
  }
}

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type DataTableFeatures = typeof dataTableFeatures;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DataTableColumnDef<TData extends RowData, TValue = any> = ColumnDef<
  DataTableFeatures,
  TData,
  TValue
>;

export interface DataTableProps<TData extends RowData> {
  data: TData[];
  columns: DataTableColumnDef<TData>[];
  variant?: "dark" | "light";
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  initialSorting?: SortingState;
  topRow?: ReactNode;
  hasTopRow?: boolean;
  getRowId?: (originalRow: TData, index: number) => string;
  className?: string;
}

function getVisiblePages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const pages: Array<number | "ellipsis"> = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);
  if (start > 1) pages.push("ellipsis");
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < total - 2) pages.push("ellipsis");
  pages.push(total - 1);
  return pages;
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  variant = "dark",
  title,
  icon,
  actions,
  searchable = false,
  searchPlaceholder = "Tìm kiếm...",
  emptyMessage = "Chưa có dữ liệu nào.",
  pageSize = 10,
  pageSizeOptions,
  initialSorting = [],
  topRow,
  hasTopRow = false,
  getRowId,
  className,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = useState<string>("");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId,
    globalFilterFn: "includesString",
    state: {
      sorting,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    autoResetPageIndex: false,
  });

  const handleSearchChange = (value: string) => {
    setGlobalFilter(value);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const isDark = variant === "dark";
  const rows = table.getRowModel().rows;
  const totalFiltered = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const currentPageIndex = table.state.pagination.pageIndex;
  const currentPageSize = table.state.pagination.pageSize;
  const startRow = totalFiltered === 0 ? 0 : currentPageIndex * currentPageSize + 1;
  const endRow = Math.min((currentPageIndex + 1) * currentPageSize, totalFiltered);
  const showToolbar = Boolean(title || icon || actions || searchable);
  const showPagination = pageCount > 1 || Boolean(pageSizeOptions && totalFiltered > 0);

  return (
    <div
      className={cn(
        "rounded-xl overflow-hidden w-full",
        isDark
          ? "bg-[#0a1520] border border-white/10 shadow-2xl"
          : "bg-white border border-gray-200 shadow-sm",
        className
      )}
    >
      {showToolbar && (
        <div
          className={cn(
            "p-4 border-b flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3",
            isDark
              ? "border-white/10 bg-[#162a40]/50 backdrop-blur-md"
              : "border-gray-200 bg-gray-50/80"
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon}
            {title && (
              <h3
                className={cn(
                  "font-bold text-sm uppercase tracking-wider truncate",
                  isDark ? "text-white" : "text-gray-900"
                )}
              >
                {title}
              </h3>
            )}
            <span
              className={cn(
                "text-xs font-medium px-2 py-0.5 rounded-full shrink-0",
                isDark
                  ? "bg-white/10 text-gray-300"
                  : "bg-gray-200/80 text-gray-700"
              )}
            >
              {totalFiltered}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-end">
            {searchable && (
              <div className="relative flex-1 sm:flex-initial sm:w-60 min-w-[180px]">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"
                />
                <input
                  type="text"
                  value={globalFilter}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className={cn(
                    "w-full pl-9 pr-8 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-1",
                    isDark
                      ? "bg-[#0a1520] border-white/15 text-white placeholder-gray-500 focus:border-[#c19d68] focus:ring-[#c19d68]"
                      : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
                  )}
                />
                {globalFilter && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange("")}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className={cn(
                      "absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded",
                      isDark
                        ? "text-gray-400 hover:text-white"
                        : "text-gray-400 hover:text-gray-700"
                    )}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
            {actions}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table
          className={cn(
            "w-full text-left text-sm",
            isDark ? "text-gray-300" : "text-gray-700"
          )}
        >
          <thead
            className={cn(
              "uppercase text-xs border-b",
              isDark
                ? "bg-[#1a2d42] text-gray-400 border-white/10"
                : "bg-gray-100/80 text-gray-600 border-gray-200"
            )}
          >
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const metaClass = header.column.columnDef.meta?.headerClassName;
                  return (
                    <th
                      key={header.id}
                      className={cn("px-4 py-3 font-semibold whitespace-nowrap", metaClass)}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "inline-flex items-center gap-1.5 uppercase tracking-wide transition-colors cursor-pointer select-none",
                            isDark ? "hover:text-white" : "hover:text-gray-900"
                          )}
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp size={13} className={isDark ? "text-[#c19d68]" : "text-blue-600"} />
                          ) : sorted === "desc" ? (
                            <ArrowDown size={13} className={isDark ? "text-[#c19d68]" : "text-blue-600"} />
                          ) : (
                            <ArrowUpDown size={13} className="opacity-40" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className={cn("divide-y", isDark ? "divide-white/5" : "divide-gray-100")}>
            {topRow}
            {rows.length === 0 && !hasTopRow ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className={cn(
                    "px-4 py-8 text-center text-sm italic",
                    isDark ? "text-gray-500" : "text-gray-400"
                  )}
                >
                  {globalFilter ? "Không tìm thấy kết quả phù hợp." : emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "transition-colors group",
                    isDark ? "hover:bg-white/5" : "hover:bg-gray-50"
                  )}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn("px-4 py-3", cell.column.columnDef.meta?.cellClassName)}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div
          className={cn(
            "px-4 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-sm",
            isDark
              ? "border-white/10 bg-[#0e1e2e] text-gray-400"
              : "border-gray-200 bg-gray-50/70 text-gray-600"
          )}
        >
          <div className="flex items-center gap-3">
            <span>
              Hiển thị{" "}
              <span className={cn("font-medium", isDark ? "text-white" : "text-gray-900")}>
                {startRow}
              </span>
              –
              <span className={cn("font-medium", isDark ? "text-white" : "text-gray-900")}>
                {endRow}
              </span>{" "}
              /{" "}
              <span className={cn("font-medium", isDark ? "text-white" : "text-gray-900")}>
                {totalFiltered}
              </span>
            </span>
            {pageSizeOptions && pageSizeOptions.length > 0 && (
              <select
                value={currentPageSize}
                onChange={(e) => {
                  const nextSize = Number(e.target.value);
                  setPagination({ pageIndex: 0, pageSize: nextSize });
                }}
                aria-label="Số dòng mỗi trang"
                className={cn(
                  "rounded-md border px-2 py-1 text-xs focus:outline-none",
                  isDark
                    ? "bg-[#0a1520] border-white/15 text-gray-200"
                    : "bg-white border-gray-200 text-gray-700"
                )}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size} / trang
                  </option>
                ))}
              </select>
            )}
          </div>

          {pageCount > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors disabled:opacity-40",
                  isDark
                    ? "bg-white/5 hover:bg-white/10 text-gray-300"
                    : "bg-white border border-gray-200 hover:bg-gray-100 text-gray-700"
                )}
              >
                <ChevronLeft size={14} /> Trước
              </button>

              <div className="flex items-center gap-1 px-1">
                {getVisiblePages(currentPageIndex, pageCount).map((entry, idx) =>
                  entry === "ellipsis" ? (
                    <span key={`e-${idx}`} className="px-1 text-xs opacity-60">
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => table.setPageIndex(entry)}
                      className={cn(
                        "w-7 h-7 flex items-center justify-center rounded-md text-xs transition-colors",
                        entry === currentPageIndex
                          ? isDark
                            ? "bg-[#c19d68] text-[#0a1520] font-bold"
                            : "bg-blue-600 text-white font-bold"
                          : isDark
                            ? "text-gray-400 hover:bg-white/5"
                            : "text-gray-600 hover:bg-gray-200/70"
                      )}
                    >
                      {entry + 1}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors disabled:opacity-40",
                  isDark
                    ? "bg-white/5 hover:bg-white/10 text-gray-300"
                    : "bg-white border border-gray-200 hover:bg-gray-100 text-gray-700"
                )}
              >
                Sau <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
