import { ChevronLeft, ChevronRight } from "lucide-react";
import React from "react";
import { useTranslation } from "~/shared/lib/i18n";

export type PaginationProps = {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  itemName?: string;
  showPageNumbers?: boolean;
};

export const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

export default function Pagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  className = "",
  itemName,
  showPageNumbers = true,
}: PaginationProps) {
  const { t } = useTranslation();
  const safePageSize = pageSize > 0 ? pageSize : 10;
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * safePageSize + 1;
  const endItem = Math.min(currentPage * safePageSize, totalCount);

  const handlePageSizeChange = (newSize: number) => {
    if (!onPageSizeChange) return;
    onPageSizeChange(newSize);
    const newTotalPages = Math.max(1, Math.ceil(totalCount / newSize));
    if (currentPage > newTotalPages) {
      onPageChange(newTotalPages);
    }
  };

  const getPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (currentPage >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }
    return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
  };

  return (
    <nav
      aria-label={t("common.paginationNavigation")}
      className={`flex flex-col gap-3 rounded-[20px] border border-[#e6e8ee] bg-white px-5 py-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800 dark:bg-[#131b2a] ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#5e6270] dark:text-slate-400">
        <p>
          {t("common.showing", "Showing")}{" "}
          <span className="font-semibold text-[#22252e] tabular-nums dark:text-white">
            {startItem}-{endItem}
          </span>{" "}
          {t("common.of", "of")}{" "}
          <span className="font-semibold text-[#22252e] tabular-nums dark:text-white">
            {totalCount}
          </span>{" "}
          {itemName ?? t("cart.items", "items")}
        </p>

        {onPageSizeChange && pageSizeOptions.length > 0 ? (
          <div className="flex items-center gap-2 border-l border-[#e6e8ee] pl-3 dark:border-slate-700">
            <label
              htmlFor="pagination-page-size"
              className="text-xs font-medium text-[#5e6270] dark:text-slate-400"
            >
              {t("common.perPage", "Per page:")}
            </label>
            <select
              id="pagination-page-size"
              aria-label={t("common.perPage", "Select number of items per page")}
              value={safePageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="rounded-full border border-[#e6e8ee] bg-[#f7f8fa] px-3 py-1 text-xs font-semibold text-[#22252e] transition hover:border-[#d5d9e2] focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-1.5 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label={t("common.previousPage", "Previous page")}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] transition hover:bg-[#f7f8fa] hover:text-[#22252e] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        {showPageNumbers ? (
          <div className="flex items-center gap-1">
            {getPageNumbers().map((item, idx) => {
              if (item === "...") {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    className="grid h-9 w-7 place-items-center text-xs font-semibold text-[#5e6270] select-none"
                  >
                    …
                  </span>
                );
              }
              const isSelected = item === currentPage;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={isSelected ? "page" : undefined}
                  className={`grid h-9 min-w-9 cursor-pointer place-items-center rounded-full px-2.5 text-xs font-semibold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${
                    isSelected
                      ? "bg-primary text-primary-content shadow-xs"
                      : "border border-transparent text-[#3f4451] hover:border-[#e6e8ee] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="min-w-20 text-center text-xs font-semibold uppercase tracking-widest text-[#5e6270] tabular-nums">
            {currentPage} / {totalPages}
          </span>
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label={t("common.nextPage", "Next page")}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] transition hover:bg-[#f7f8fa] hover:text-[#22252e] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
