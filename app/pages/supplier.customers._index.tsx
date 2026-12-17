import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getMyClients } from "~/shared/api";
import {
  getHorecaUsers,
  getLoggedInUser,
  getOrdersForSupplier,
} from "~/shared/lib/indexed-db";
import {
  DashboardTableContent,
  TableLayout,
  type TableColumn,
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

type SupplierCustomer = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  activityType: string;
  address: string;
  totalOrders: number;
  totalRevenue?: number;
  status: "Active";
};

export default function SupplierCustomersPage() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<SupplierCustomer[]>([]);

  const columns: TableColumn<SupplierCustomer>[] = useMemo(
    () => [
      {
        id: "customer",
        header: t("orders.customer"),
        cell: (customer) => (
          <div>
            <p className="font-semibold text-[#22252e]">{customer.companyName}</p>
            <p className="mt-0.5 text-xs text-[#5e6270]">{customer.email}</p>
          </div>
        ),
      },
      {
        id: "activity-type",
        header: t("auth.activityType"),
        cell: (customer) => (
          <span className="inline-flex rounded-full border border-[#e6e8ee] bg-[#f7f8fa] px-2.5 py-0.5 text-xs font-semibold text-[#3f4451]">
            {customer.activityType}
          </span>
        ),
      },
      {
        id: "location",
        header: t("common.address"),
        cell: (customer) => (
          <span className="text-[#3f4451]">{customer.address}</span>
        ),
      },
      {
        id: "orders",
        header: t("nav.orders"),
        cell: (customer) => (
          <div>
            <span className="font-semibold text-[#22252e] tabular-nums">{customer.totalOrders}</span>
            {customer.totalRevenue && customer.totalRevenue > 0 ? (
              <p className="mt-0.5 text-xs font-semibold text-[#15803d] tabular-nums">
                {new Intl.NumberFormat("hy-AM", {
                  style: "currency",
                  currency: "AMD",
                  maximumFractionDigits: 0,
                }).format(customer.totalRevenue)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "status",
        header: t("common.status"),
        cell: (customer) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              customer.status === "Active"
                ? "border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]"
                : "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270]"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${customer.status === "Active" ? "bg-[#15803d]" : "bg-[#6b7280]"}`} aria-hidden="true" />
            {customer.status === "Active" ? t("employees.active") : customer.status}
          </span>
        ),
      },
    ],
    [t],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [searchValue, setSearchValue] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>(
    [],
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const customerSearchFilters = useMemo<SearchFilterDefinition[]>(
    () => [
      {
        id: "status",
        label: t("common.status"),
        options: [{ value: "Active", label: t("employees.active") }],
      },
      {
        id: "activityType",
        label: t("auth.activityType"),
        options: Array.from(
          new Set(customers.map((customer) => customer.activityType)),
        ).map((activityType) => ({ value: activityType, label: activityType })),
      },
    ],
    [customers, t],
  );

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      try {
        const backendClients = await getMyClients();
        if (Array.isArray(backendClients) && backendClients.length > 0) {
          if (!isCurrent) return;
          const clientsWithOrders = backendClients.filter(
            (client) => (client.totalOrders ?? client.totalOrdersCount ?? 0) > 0,
          );
          setCustomers(
            clientsWithOrders.map((client) => ({
              id: client.id || client.clientId || client.restaurantId || "client",
              companyName: client.companyName || client.restaurantName || "Client Company",
              contactName: client.contactPerson || client.companyName || client.restaurantName || "—",
              email: client.email || "—",
              activityType: "HORECA",
              address: client.address || "Yerevan",
              totalOrders: client.totalOrders ?? client.totalOrdersCount ?? 0,
              totalRevenue: (client as any).totalSpent ?? (client as any).totalRevenue ?? 0,
              status: "Active",
            })),
          );
          return;
        }
      } catch {
        // fallback to local data
      }

      const [horecaUsers, user] = await Promise.all([
        getHorecaUsers(),
        getLoggedInUser(),
      ]);
      const orders =
        user?.role === "supplier" ? await getOrdersForSupplier(user.id) : [];
      const orderCountByCustomerId = new Map<string, number>();
      const revenueByCustomerId = new Map<string, number>();

      for (const order of orders) {
        if (!order.horecaAccountId) continue;
        orderCountByCustomerId.set(
          order.horecaAccountId,
          (orderCountByCustomerId.get(order.horecaAccountId) ?? 0) + 1,
        );
        if (order.status !== "Cancelled" && order.status !== "Rejected") {
          const orderRevenue = order.lines.reduce(
            (sum, line) => sum + line.offeredPrice * line.offeredQuantity,
            0,
          );
          revenueByCustomerId.set(
            order.horecaAccountId,
            (revenueByCustomerId.get(order.horecaAccountId) ?? 0) + orderRevenue,
          );
        }
      }

      if (!isCurrent) return;

      const matchedHorecaUsers = horecaUsers.filter(
        (u) => (orderCountByCustomerId.get(u.id) ?? 0) > 0,
      );

      const matchedIds = new Set(matchedHorecaUsers.map((u) => u.id));
      const extraClients: SupplierCustomer[] = [];

      for (const [clientId, count] of orderCountByCustomerId.entries()) {
        if (count > 0 && !matchedIds.has(clientId)) {
          const sampleOrder = orders.find((o) => o.horecaAccountId === clientId);
          extraClients.push({
            id: clientId,
            companyName: sampleOrder?.horecaName || `Client ${clientId.slice(0, 8)}`,
            contactName: sampleOrder?.horecaContactName || sampleOrder?.horecaName || "—",
            email: sampleOrder?.horecaEmail || "—",
            activityType: "HORECA",
            address: sampleOrder?.horecaAddress || sampleOrder?.deliveryAddress || "Yerevan",
            totalOrders: count,
            totalRevenue: revenueByCustomerId.get(clientId) ?? 0,
            status: "Active" as const,
          });
        }
      }

      setCustomers([
        ...matchedHorecaUsers.map((user) => ({
          id: user.id,
          companyName: user.companyName,
          contactName: user.displayName,
          email: user.email,
          activityType: "HORECA",
          address: user.address,
          totalOrders: orderCountByCustomerId.get(user.id) ?? 0,
          totalRevenue: revenueByCustomerId.get(user.id) ?? 0,
          status: "Active" as const,
        })),
        ...extraClients,
      ]);
    })()
      .catch(() => {
        if (isCurrent) {
          setLoadError(t("common.noResults"));
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [t]);

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch = [
      customer.id,
      customer.companyName,
      customer.contactName,
      customer.email,
      customer.activityType,
      customer.address,
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearchValue);

    const matchesFilters = selectedFilters.every((filter) => {
      const customerValue =
        filter.filterId === "status" ? customer.status : customer.activityType;
      const doesMatch = customerValue === filter.value;

      return filter.operator === "is" ? doesMatch : !doesMatch;
    });

    return matchesSearch && matchesFilters;
  });
  const visibleCustomers = filteredCustomers.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  function handleSearchChange(value: string) {
    setSearchValue(value);
    setPage(1);
  }

  function handleSelectedFiltersChange(filters: SearchFilterValue[]) {
    setSelectedFilters(filters);
    setPage(1);
  }

  return (
    <DashboardTableContent>
      <TableLayout
        title={t("customers.title")}
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t("customers.searchPlaceholder")}
        searchFilters={customerSearchFilters}
        selectedSearchFilters={selectedFilters}
        onSelectedSearchFiltersChange={handleSelectedFiltersChange}
        columns={columns}
        rows={visibleCustomers}
        getRowKey={(customer) => customer.id}
        rowLink={(customer) => `/supplier/customers/${customer.id}`}
        isLoading={isLoading}
        errorMessage={loadError}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        totalCount={filteredCustomers.length}
        emptyMessage={t("common.noResults")}
      />
    </DashboardTableContent>
  );
}
