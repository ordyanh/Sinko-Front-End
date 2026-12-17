import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import IconButton from "./icon-button";
import SearchFilter, {
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "./search-filter";
import { useTranslation } from "~/shared/lib/i18n";

export type TableColumn<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
  headerClassName?: string;
};

export type TableRowAction<Row> = {
  label: string | ((row: Row) => string);
  icon: ReactNode;
  onClick: (row: Row) => void;
  disabled?: (row: Row) => boolean;
  variant?: "default" | "danger";
};

type TableLayoutProps<Row> = {
  title: string;
  icon: ReactNode;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  additionalContent?: ReactNode;
  /** Optional filter chips row rendered inside the table card directly beneath the search bar (Figma Orders 319:406) */
  filterBar?: ReactNode;
  searchPrefix?: ReactNode;
  searchSuffix?: ReactNode;
  searchValue?: string;
  defaultSearchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchFilters?: SearchFilterDefinition[];
  selectedSearchFilters?: SearchFilterValue[];
  defaultSelectedSearchFilters?: SearchFilterValue[];
  onSelectedSearchFiltersChange?: (filters: SearchFilterValue[]) => void;
  dateFilterValue?: string;
  defaultDateFilterValue?: string;
  onDateFilterChange?: (value: string) => void;
  dateFilterLabel?: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row, index: number) => string | number;
  rowActions?: TableRowAction<Row>[];
  rowLink?: (row: Row) => string;
  isLoading?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  showPageSizeSelector?: boolean;
  totalCount?: number;
  className?: string;
};

const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

function joinClassNames(...classNames: Array<string | undefined>) {
  return classNames.filter(Boolean).join(" ");
}

export default function TableLayout<Row>({
  title,
  icon,
  primaryAction,
  secondaryActions,
  additionalContent,
  filterBar,
  searchPrefix,
  searchSuffix,
  searchValue,
  defaultSearchValue = "",
  onSearchChange,
  searchPlaceholder = "Search",
  searchFilters = [],
  selectedSearchFilters,
  defaultSelectedSearchFilters,
  onSelectedSearchFiltersChange,
  dateFilterValue,
  defaultDateFilterValue,
  onDateFilterChange,
  dateFilterLabel,
  columns,
  rows,
  getRowKey,
  rowActions = [],
  rowLink,
  isLoading = false,
  errorMessage,
  emptyMessage,
  page,
  defaultPage = 1,
  onPageChange,
  pageSize,
  defaultPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageSizeChange,
  showPageSizeSelector = true,
  totalCount = rows.length,
  className,
}: TableLayoutProps<Row>) {
  const { t } = useTranslation();
  const effectiveEmptyMessage = emptyMessage ?? t("common.noResults");
  const [uncontrolledSearchValue, setUncontrolledSearchValue] =
    useState(defaultSearchValue);
  const [uncontrolledPage, setUncontrolledPage] = useState(defaultPage);
  const [uncontrolledPageSize, setUncontrolledPageSize] =
    useState(defaultPageSize);
  const navigate = useNavigate();
  const currentSearchValue = searchValue ?? uncontrolledSearchValue;
  const currentPage = page ?? uncontrolledPage;
  const currentPageSize = pageSize ?? uncontrolledPageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / currentPageSize));
  const currentPageStart =
    totalCount === 0 ? 0 : (currentPage - 1) * currentPageSize + 1;
  const currentPageEnd = Math.min(currentPage * currentPageSize, totalCount);
  const columnCount = columns.length + (rowActions.length > 0 ? 1 : 0);

  function handleSearchChange(nextValue: string) {
    if (searchValue === undefined) setUncontrolledSearchValue(nextValue);
    onSearchChange?.(nextValue);
  }

  function changePage(nextPage: number) {
    const clampedPage = Math.min(Math.max(nextPage, 1), totalPages);
    if (page === undefined) {
      setUncontrolledPage(clampedPage);
    }
    onPageChange?.(clampedPage);
  }

  function handlePageSizeChange(nextSize: number) {
    if (pageSize === undefined) {
      setUncontrolledPageSize(nextSize);
    }
    onPageSizeChange?.(nextSize);

    const newTotalPages = Math.max(1, Math.ceil(totalCount / nextSize));
    if (currentPage > newTotalPages) {
      changePage(newTotalPages);
    }
  }

  return (
    <div className={joinClassNames("flex flex-col gap-6", className)}>
      {/* SYNKO Page Title Bar (Figma 319:449) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="synko-icon-tile inline-flex h-11 w-11 shrink-0 items-center justify-center">
            {icon}
          </span>
          <h1 className="truncate text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] dark:text-white">
            {title}
          </h1>
        </div>

        {primaryAction || secondaryActions ? (
          <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
            {secondaryActions}
            {primaryAction}
          </div>
        ) : null}
      </div>

      {additionalContent ? <div>{additionalContent}</div> : null}

      {/* SYNKO Rounded Table Card (Figma 319:459 / 326:38 / 332:447) */}
      <section className="overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-[#131b2a]">
        <div className="flex flex-col gap-3.5 border-b border-[#e6e8ee] px-5 py-4 dark:border-slate-800">
          <div className="flex min-h-[46px] flex-wrap items-center gap-2.5">
            {searchPrefix}
            <SearchFilter
              className="min-w-0 flex-1"
              value={currentSearchValue}
              onValueChange={handleSearchChange}
              placeholder={searchPlaceholder}
              filters={searchFilters}
              selectedFilters={selectedSearchFilters}
              defaultSelectedFilters={defaultSelectedSearchFilters}
              onSelectedFiltersChange={onSelectedSearchFiltersChange}
              dateFilterValue={dateFilterValue}
              defaultDateFilterValue={defaultDateFilterValue}
              onDateFilterChange={onDateFilterChange}
              dateFilterLabel={dateFilterLabel}
            />
            {searchSuffix}
          </div>
          {filterBar ? <div>{filterBar}</div> : null}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-2xl border-collapse text-left">
            <thead className="sticky top-0 z-20 bg-[#f7f8fa] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5e6270] dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={joinClassNames(
                      "whitespace-nowrap border-b border-[#e6e8ee] bg-[#f7f8fa] px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-[#182234]",
                      index === 0
                        ? "sticky left-0 z-10 border-r border-[#e6e8ee] dark:border-slate-800"
                        : undefined,
                      column.headerClassName,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
                {rowActions.length > 0 ? (
                  <th
                    scope="col"
                    className="border-b border-[#e6e8ee] px-5 py-3.5 text-right sm:px-6 dark:border-slate-800"
                  >
                    {t("common.actions")}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e8ee] text-sm text-[#3f4451] dark:divide-slate-800 dark:text-slate-200">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-5 py-16 text-center sm:px-6"
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-[#5e6270]">
                      <LoaderCircle
                        className="h-4 w-4 animate-spin text-primary"
                        aria-hidden="true"
                      />
                      {t("common.loading")}
                    </span>
                  </td>
                </tr>
              ) : errorMessage ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-5 py-16 text-center text-sm text-error sm:px-6"
                  >
                    {errorMessage}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-5 py-16 text-center text-sm text-[#5e6270] sm:px-6"
                  >
                    {effectiveEmptyMessage}
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const rowKey = getRowKey(row, index);
                  const rowDestination = rowLink?.(row);

                  return (
                    <tr
                      key={rowKey}
                      className={joinClassNames(
                        "group transition-colors hover:bg-[#f7f8fa]/85 dark:hover:bg-slate-800/50",
                        rowDestination ? "cursor-pointer" : undefined,
                      )}
                      onClick={
                        rowDestination
                          ? () => navigate(rowDestination)
                          : undefined
                      }
                      onKeyDown={
                        rowDestination
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                navigate(rowDestination);
                              }
                            }
                          : undefined
                      }
                      tabIndex={rowDestination ? 0 : undefined}
                      role={rowDestination ? "link" : undefined}
                    >
                      {columns.map((column, columnIndex) => (
                        <td
                          key={column.id}
                          className={joinClassNames(
                            "px-5 py-4 sm:px-6",
                            columnIndex === 0
                              ? "sticky left-0 z-10 border-r border-[#e6e8ee]/80 bg-white transition-colors group-hover:bg-[#f7f8fa] dark:border-slate-800 dark:bg-[#131b2a] dark:group-hover:bg-slate-800/80"
                              : undefined,
                            column.className,
                          )}
                        >
                          {column.cell(row)}
                        </td>
                      ))}
                      {rowActions.length > 0 ? (
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex justify-end gap-1">
                            {rowActions.map((action) => {
                              const actionLabel =
                                typeof action.label === "function"
                                  ? action.label(row)
                                  : action.label;

                              return (
                                <IconButton
                                  key={`${String(rowKey)}-${actionLabel}`}
                                  icon={action.icon}
                                  label={actionLabel}
                                  size="sm"
                                  variant={action.variant ?? "default"}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    action.onClick(row);
                                  }}
                                  disabled={action.disabled?.(row)}
                                />
                              );
                            })}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SYNKO Clean Table Footer (Figma 319:406) */}
        <footer className="flex flex-col gap-3 border-t border-[#e6e8ee] bg-white px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800 dark:bg-[#131b2a]">
          <div className="flex flex-wrap items-center gap-3 text-[#5e6270] dark:text-slate-400">
            <p className="text-[13px]">
              {t("common.showing")}{" "}
              <span className="font-semibold text-[#22252e] tabular-nums dark:text-slate-100">
                {currentPageStart}–{currentPageEnd}
              </span>{" "}
              {t("common.of")}{" "}
              <span className="font-semibold text-[#22252e] tabular-nums dark:text-slate-100">
                {totalCount}
              </span>
            </p>

            {showPageSizeSelector && pageSizeOptions.length > 0 ? (
              <div className="flex items-center gap-2 border-l border-[#e6e8ee] pl-3 dark:border-slate-700">
                <label
                  htmlFor="table-page-size"
                  className="text-[13px] font-medium text-[#5e6270] dark:text-slate-400"
                >
                  {t("common.perPage")}
                </label>
                <select
                  id="table-page-size"
                  aria-label="Select number of items per page"
                  value={currentPageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="rounded-full border border-[#e6e8ee] bg-white px-3 py-1 text-xs font-semibold text-[#22252e] transition hover:border-[#d5d9e2] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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

          <div className="flex items-center gap-1.5">
            <IconButton
              icon={<ChevronLeft aria-hidden="true" />}
              label={t("common.previousPage")}
              className="rounded-full border border-[#e6e8ee] bg-white hover:border-[#d5d9e2]"
              onClick={() => changePage(currentPage - 1)}
              disabled={currentPage <= 1}
            />
            <div className="flex items-center gap-1 px-1">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, idx) => {
                let pageNum = idx + 1;
                if (totalPages > 5 && currentPage > 3) {
                  pageNum = Math.min(currentPage - 2 + idx, totalPages - 4 + idx);
                }
                const isCurrent = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => changePage(pageNum)}
                    className={`inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-semibold tabular-nums transition ${
                      isCurrent
                        ? "bg-primary text-primary-content shadow-xs"
                        : "text-[#5e6270] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <IconButton
              icon={<ChevronRight aria-hidden="true" />}
              label={t("common.nextPage")}
              className="rounded-full border border-[#e6e8ee] bg-white hover:border-[#d5d9e2]"
              onClick={() => changePage(currentPage + 1)}
              disabled={currentPage >= totalPages}
            />
          </div>
        </footer>
      </section>
    </div>
  );
}
