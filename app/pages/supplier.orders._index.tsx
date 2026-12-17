import { Check, ClipboardList, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslation, getLocalizedOrderStatus } from "~/shared/lib/i18n";
import { type CustomerOrderStatus } from "~/entities/horeca";
import { getLoggedInUser, getOrdersForSupplier } from "~/shared/lib/indexed-db";
import {
  DashboardTableContent,
  TableLayout,
  type TableColumn,
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "~/shared/ui";

type SupplierOrderRow = {
  id: string;
  orderNum?: string;
  date: string;
  status: CustomerOrderStatus;
  itemCount: number;
  total: number;
  customerId: string;
  customerName: string;
};

/** Exact SYNKO Figma Order Status Badge tokens (319:406) */
const orderStatusClasses: Record<CustomerOrderStatus, string> = {
  New: "bg-[#fffbeb] text-[#b45309]",
  Rejected: "bg-[#fef3f2] text-[#b42318]",
  "Waiting for restaurant confirmation": "bg-[#f2f4f8] text-[#3f4451]",
  Confirmed: "bg-[#eff6ff] text-[#1d4ed8]",
  Preparing: "bg-[#f5f3ff] text-[#6d28d9]",
  Shipped: "bg-[#ecfeff] text-[#0e7490]",
  Delivered: "bg-[#ecfdf3] text-[#15803d]",
  Cancelled: "bg-[#fef3f2] text-[#b42318]",
};

/** Exact SYNKO Figma Status Filter Chip dot colors (319:460) */
const statusDotColors: Record<CustomerOrderStatus, string> = {
  New: "bg-[#d97706]",
  Rejected: "bg-[#be123c]",
  "Waiting for restaurant confirmation": "bg-[#64748b]",
  Confirmed: "bg-[#2563eb]",
  Preparing: "bg-[#7c3aed]",
  Shipped: "bg-[#0891b2]",
  Delivered: "bg-[#16a34a]",
  Cancelled: "bg-[#ef4444]",
};

function getSupplierOrderStatusFilters(t: (k: string, f?: string) => string) {
  return (Object.keys(orderStatusClasses) as CustomerOrderStatus[]).map(
    (status) => ({ value: status, label: getLocalizedOrderStatus(status, t) }),
  );
}

const orderOverviewValues = ["new", "in-progress", "closed"] as const;
type OrderOverview = (typeof orderOverviewValues)[number];

function getOrderOverviewFilters(
  t: (k: string, f?: string) => string,
): Array<{ value: OrderOverview; label: string }> {
  return [
    { value: "new", label: t("orders.newOrdersGroup", "New orders") },
    { value: "in-progress", label: t("orders.inProgressOrdersGroup", "Orders in progress") },
    { value: "closed", label: t("orders.closedOrdersGroup", "Closed orders") },
  ];
}

const statusesByOverview: Record<OrderOverview, CustomerOrderStatus[]> = {
  new: ["New", "Rejected"],
  "in-progress": [
    "Waiting for restaurant confirmation",
    "Confirmed",
    "Preparing",
    "Shipped",
  ],
  closed: ["Delivered", "Cancelled"],
};

function isOrderOverview(value: string | null): value is OrderOverview {
  return orderOverviewValues.some((filter) => filter === value);
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("hy-AM", {
    style: "currency",
    currency: "AMD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function SupplierOrdersPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get("search") ?? "");
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const customerId = searchParams.get("customerId");
  const overviewFromUrl = searchParams.get("overview");
  const selectedOverview = isOrderOverview(overviewFromUrl)
    ? overviewFromUrl
    : null;
  const [allOrders, setAllOrders] = useState<SupplierOrderRow[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) {
      setSearchValue(q);
      setPage(1);
    }
  }, [searchParams]);

  const columns: TableColumn<SupplierOrderRow>[] = useMemo(
    () => [
      {
        id: "order",
        header: t("orders.orderId"),
        cell: (order) => (
          <div>
            <span className="font-semibold text-[#22252e] dark:text-white">
              {order.orderNum || order.id}
            </span>
            <p className="mt-0.5 text-xs text-[#5e6270] dark:text-slate-400">
              {order.date && !isNaN(new Date(order.date).getTime())
                ? new Date(order.date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </p>
          </div>
        ),
      },
      {
        id: "customer",
        header: t("orders.customer"),
        cell: (order) => (
          <span className="font-medium text-[#3f4451] dark:text-slate-200">
            {order.customerName}
          </span>
        ),
      },
      {
        id: "items",
        header: t("orders.items"),
        cell: (order) => (
          <span className="tabular-nums text-[#3f4451] dark:text-slate-300">
            {order.itemCount}
          </span>
        ),
      },
      {
        id: "status",
        header: t("orders.status"),
        cell: (order) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${orderStatusClasses[order.status]}`}
          >
            {getLocalizedOrderStatus(order.status, t)}
          </span>
        ),
      },
      {
        id: "total",
        header: t("orders.total"),
        cell: (order) => (
          <span className="font-semibold text-[#22252e] tabular-nums dark:text-white">
            {formatCurrency(order.total)}
          </span>
        ),
      },
    ],
    [t],
  );

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      if (!user || user.role !== "supplier") return;
      const orders = await getOrdersForSupplier(user.id);
      if (!isCurrent) return;
      setAllOrders(
        orders.map((order) => ({
          id: order.id,
          orderNum: order.orderNum || order.orderNumber || order.id,
          date: order.placedAt,
          status: order.status,
          itemCount: order.lines.reduce(
            (count, line) => count + line.offeredQuantity,
            0,
          ),
          total: order.lines.reduce(
            (sum, line) => sum + line.offeredPrice * line.offeredQuantity,
            0,
          ),
          customerId: order.horecaAccountId,
          customerName: order.horecaName,
        })),
      );
    })().finally(() => {
      if (isCurrent) setIsLoadingOrders(false);
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    setSelectedFilters((current) => [
      ...current.filter((filter) => filter.filterId !== "overview"),
      ...(selectedOverview
        ? [
            {
              id: "dashboard-order-overview",
              filterId: "overview",
              operator: "is" as const,
              value: selectedOverview,
            },
          ]
        : []),
    ]);
    setPage(1);
  }, [selectedOverview]);

  const customerFilteredOrders = customerId
    ? allOrders.filter((order) => order.customerId === customerId)
    : allOrders;
  const customerName = customerFilteredOrders[0]?.customerName;

  const supplierOrderSearchFilters: SearchFilterDefinition[] = useMemo(
    () => [
      {
        id: "status",
        label: t("orders.status", "Status"),
        options: getSupplierOrderStatusFilters(t),
      },
      {
        id: "overview",
        label: t("orders.orderGroup", "Order group"),
        options: getOrderOverviewFilters(t),
      },
      {
        id: "customer",
        label: t("orders.customer", "Customer"),
        options: Array.from(
          new Set(customerFilteredOrders.map((order) => order.customerName)),
        ).map((customer) => ({ value: customer, label: customer })),
      },
    ],
    [customerFilteredOrders, t],
  );

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const filteredOrders = customerFilteredOrders.filter((order) => {
    const matchesSearch = [order.orderNum, order.id, order.customerName, order.status]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearchValue);
    const matchesFilters = selectedFilters.every((filter) => {
      if (filter.filterId === "overview") {
        const matchesOverview =
          statusesByOverview[filter.value as OrderOverview]?.includes(order.status) ??
          false;
        return filter.operator === "is" ? matchesOverview : !matchesOverview;
      }
      const orderValue =
        filter.filterId === "status" ? order.status : order.customerName;
      const doesMatch = orderValue === filter.value;
      return filter.operator === "is" ? doesMatch : !doesMatch;
    });
    return matchesSearch && matchesFilters;
  });

  const visibleOrders = filteredOrders.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  function handleSearchChange(value: string) {
    setSearchValue(value);
    setPage(1);
  }

  function handleSelectedFiltersChange(filters: SearchFilterValue[]) {
    setSelectedFilters(filters);
    const overviewFilter = filters.find(
      (filter) => filter.filterId === "overview" && filter.operator === "is",
    );
    setSearchParams((params) => {
      if (overviewFilter && isOrderOverview(overviewFilter.value)) {
        params.set("overview", overviewFilter.value);
      } else {
        params.delete("overview");
      }
      return params;
    });
    setPage(1);
  }

  function clearCustomerFilter() {
    setSearchParams((params) => {
      params.delete("customerId");
      return params;
    });
    setPage(1);
  }

  const activeStatusFilter =
    selectedFilters.find((f) => f.filterId === "status" && f.operator === "is")?.value ??
    (selectedOverview ? `group:${selectedOverview}` : "All");

  const statusChipList: CustomerOrderStatus[] = [
    "New",
    "Rejected",
    "Waiting for restaurant confirmation",
    "Confirmed",
    "Preparing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];

  function selectQuickStatusTab(tabId: string) {
    setSearchParams((params) => {
      params.delete("overview");
      return params;
    });
    setSelectedFilters((current) => {
      const cleaned = current.filter(
        (f) => f.filterId !== "status" && f.filterId !== "overview",
      );
      if (tabId === "All") return cleaned;
      return [
        ...cleaned,
        {
          id: `supplier-quick-status-${tabId}`,
          filterId: "status",
          operator: "is",
          value: tabId,
        },
      ];
    });
    setPage(1);
  }

  return (
    <DashboardTableContent>
      <TableLayout
        title={t("orders.title")}
        icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
        additionalContent={
          customerId ? (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#c7dbfd] bg-[#eff6ff] px-4 py-3 text-sm text-[#1d4ed8]"
            >
              <span>
                {t("orders.filteredByCustomer", "Filtered by customer:")}{" "}
                <span className="font-semibold">
                  {customerName ?? customerId}
                </span>
              </span>
              <button
                type="button"
                onClick={clearCustomerFilter}
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition hover:bg-[#dbeafe]"
                aria-label={t("orders.clearCustomerFilter", "Clear customer filter")}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : undefined
        }
        filterBar={
          /* Exact Figma 319:460 Status Chips Row */
          <div className="flex items-center gap-3 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => selectQuickStatusTab("All")}
              className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 text-sm font-medium text-[#22252e] transition hover:bg-[#f7f8fa] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("orders.allFilters", "All filters")}</span>
            </button>

            <span
              className="h-6 w-px shrink-0 bg-[#e6e8ee] dark:bg-slate-700"
              aria-hidden="true"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectQuickStatusTab("All")}
                className={`inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition ${
                  activeStatusFilter === "All"
                    ? "border-[#2563eb] bg-[#2563eb] text-white shadow-2xs"
                    : "border-[#e6e8ee] bg-white text-[#22252e] hover:bg-[#f7f8fa] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {activeStatusFilter === "All" ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                <span>{t("common.all", "All")}</span>
              </button>

              {statusChipList.map((status) => {
                const isActive = activeStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => selectQuickStatusTab(status)}
                    className={`inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition ${
                      isActive
                        ? "border-[#2563eb] bg-[#2563eb] text-white shadow-2xs"
                        : "border-[#e6e8ee] bg-white text-[#22252e] hover:border-[#d5d9e2] hover:bg-[#f7f8fa] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isActive ? "bg-white" : statusDotColors[status]
                      }`}
                      aria-hidden="true"
                    />
                    <span>{getLocalizedOrderStatus(status, t)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        }
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t("orders.searchOrdersPlaceholder", "Search orders")}
        searchFilters={supplierOrderSearchFilters}
        selectedSearchFilters={selectedFilters}
        onSelectedSearchFiltersChange={handleSelectedFiltersChange}
        columns={columns}
        rows={visibleOrders}
        getRowKey={(order) => order.id}
        rowLink={(order) => `/supplier/orders/${order.id}`}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        totalCount={filteredOrders.length}
        emptyMessage={
          isLoadingOrders
            ? t("orders.loadingOrders", "Loading orders…")
            : t("orders.noOrdersMatch", "No orders match your search.")
        }
      />
    </DashboardTableContent>
  );
}
