import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Filter,
  LogIn,
  RefreshCw,
  Search,
  UserCheck,
  UserCog,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  getEmployeeActivityLogs,
  getHorecaOrders,
  getSupplierOrders,
  normalizeBackendOrderStatus,
  type EmployeeActivityItem,
} from "~/shared/api";
import { useTranslation } from "~/shared/lib/i18n";
import type { ManagedEmployee } from "../model/employee-management";

export type EmployeeActivityViewProps = {
  employees: ManagedEmployee[];
  selectedEmployee?: ManagedEmployee | null;
  onClearSelectedEmployee?: () => void;
  accountId?: string;
  companyType: "supplier" | "horeca";
};

function localizeRoleName(
  rawRole: string | null | undefined,
  t: (key: string, fallback?: string) => string,
): string {
  if (!rawRole) return "";
  const normalized = rawRole.replace(/\s+/g, "").toLowerCase();
  if (normalized === "superadmin") {
    return t("employees.roleSuperAdmin", "Super Admin");
  }
  if (normalized === "admin") {
    return t("employees.roleAdmin", "Admin");
  }
  if (normalized === "purchasingemployee") {
    return t("employees.rolePurchasingEmployee", "Purchasing Employee");
  }
  if (normalized === "salesmanager") {
    return t("employees.roleSalesManager", "Sales Manager");
  }
  if (normalized === "warehousemanager") {
    return t("employees.roleWarehouseManager", "Warehouse Manager");
  }
  if (normalized === "accountant") {
    return t("employees.roleAccountant", "Accountant");
  }
  return rawRole;
}

function getActionBadgeMeta(
  actionType: string,
  t: (key: string, fallback?: string) => string,
): {
  label: string;
  badgeClass: string;
  icon: typeof Activity;
} {
  switch (actionType) {
    case "Login":
      return {
        label: t("employees.actionLogin", "System login"),
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        icon: LogIn,
      };
    case "OrderCreated":
      return {
        label: t("employees.actionOrderCreated", "Order creation"),
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: ClipboardList,
      };
    case "OrderAssigned":
      return {
        label: t("employees.actionOrderAssigned", "Order assignment"),
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
        icon: UserCheck,
      };
    case "OrderStatusChanged":
    case "PriceOfferSent":
    case "OrderCancelled":
      return {
        label: t("employees.actionOrderStatusChanged", "Order status"),
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        icon: CheckCircle2,
      };
    case "EmployeeCreated":
    case "EmployeeUpdated":
      return {
        label: t("employees.actionProfileStatus", "Profile / Status"),
        badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
        icon: UserCog,
      };
    default:
      return {
        label: t("employees.actionDefault", "Action"),
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        icon: Activity,
      };
  }
}

function formatActivityDate(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(parsed.getDate())}.${pad(parsed.getMonth() + 1)}.${parsed.getFullYear()}, ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

function formatStatusLabel(
  status: string,
  t: (key: string, fallback?: string) => string,
): string {
  const normalized = normalizeBackendOrderStatus(status);
  switch (normalized) {
    case "Draft":
    case "New":
    case "Seen":
      return t("orders.statusNew", "New");
    case "Confirmed":
    case "Accepted":
      return t("orders.statusConfirmed", "Confirmed");
    case "InProgress":
      return t("orders.statusPreparing", "Preparing");
    case "ReadyForDelivery":
      return t("orders.statusShipped", "Shipped");
    case "Delivered":
    case "Paid":
    case "Finished":
      return t("orders.statusDelivered", "Delivered");
    case "Cancelled":
      return t("orders.statusCancelled", "Cancelled");
    case "Rejected":
      return t("orders.statusRejected", "Rejected");
    case "WaitingConfirmation":
      return t("orders.statusWaitingConfirmation", "Waiting confirmation");
    default:
      return status;
  }
}

function extractOrderRefFromText(
  description?: string | null,
  fallbackId?: string | null,
): string {
  if (description) {
    const match = description.match(/(?:#|№)([A-Za-z0-9-_]+)/);
    if (match?.[1]) return match[1];
  }
  return fallbackId || "—";
}

function localizeActivityDisplay(
  item: EmployeeActivityItem,
  t: (
    key: string,
    fallbackOrParams?: string | Record<string, string | number | undefined | null>,
    params?: Record<string, string | number | undefined | null>,
  ) => string,
): { title: string; description: string; roleLabel: string } {
  const roleLabel = localizeRoleName(item.employeeRole, t);
  const orderRef = extractOrderRefFromText(item.description, item.entityId);

  // Extract optional company/amount details in parentheses or after order number if synthesized
  let extraDetails = "";
  if (item.description) {
    const companyMatch = item.description.match(/\(([^)]+)\)/);
    const amountMatch = item.description.match(/(\d[\d\s,.]*\s*֏)/);
    const parts: string[] = [];
    if (companyMatch?.[1]) parts.push(`(${companyMatch[1]})`);
    if (amountMatch?.[1]) parts.push(`— ${amountMatch[1].trim()}`);
    if (parts.length > 0) {
      extraDetails = ` ${parts.join(" ")}`;
    }
  }

  switch (item.actionType) {
    case "Login":
      return {
        title: t("employees.actionLogin", "System login"),
        description: t(
          "employees.loginDesc",
          "Employee {name} logged into the system",
          { name: item.employeeName },
        ),
        roleLabel,
      };

    case "OrderCreated":
      return {
        title: t("employees.actionOrderCreated", "Order creation"),
        description: t(
          "employees.orderCreatedDesc",
          "Employee {name} placed order #{order}{details}",
          {
            name: item.employeeName,
            order: orderRef,
            details: extraDetails,
          },
        ),
        roleLabel,
      };

    case "OrderAssigned":
      return {
        title: t("employees.actionOrderAssigned", "Order assignment"),
        description: t(
          "employees.orderAssignedDesc",
          "Employee {name} took order #{order}{details}",
          {
            name: item.employeeName,
            order: orderRef,
            details: extraDetails,
          },
        ),
        roleLabel,
      };

    case "OrderStatusChanged":
    case "PriceOfferSent":
    case "OrderCancelled": {
      const rawStatus =
        item.actionType === "OrderCancelled"
          ? "Cancelled"
          : item.actionType === "PriceOfferSent"
            ? "WaitingConfirmation"
            : item.id.startsWith("ord-status-")
              ? item.id.split("-").pop() || "Confirmed"
              : "Confirmed";
      const localizedStatus = formatStatusLabel(rawStatus, t);
      return {
        title: t(
          "employees.orderStatusChangedTitle",
          "Order status: {status}",
          { status: localizedStatus },
        ),
        description: t(
          "employees.orderStatusChangedDesc",
          "Order #{order}{details} moved to status \"{status}\"",
          {
            order: orderRef,
            details: extraDetails,
            status: localizedStatus,
          },
        ),
        roleLabel,
      };
    }

    case "EmployeeCreated":
      return {
        title: t(
          "employees.employeeRegisteredTitle",
          "Employee registered in organization",
        ),
        description: t(
          "employees.employeeRegisteredDesc",
          "Role: {role}, status: {status}",
          {
            role: roleLabel || item.employeeRole || "—",
            status: t("employees.active", "Active"),
          },
        ),
        roleLabel,
      };

    case "EmployeeUpdated": {
      if (item.id.startsWith("emp-vacation-")) {
        const dates = (item.description || "").split("|");
        return {
          title: t(
            "employees.employeeVacationTitle",
            "Employee status: On vacation",
          ),
          description: t(
            "employees.employeeVacationDesc",
            "Vacation period: {start} — {end}",
            {
              start: dates[0] || "—",
              end: dates[1] || "—",
            },
          ),
          roleLabel,
        };
      }
      return {
        title: t(
          "employees.employeeUpdatedTitle",
          "Employee details updated",
        ),
        description: t(
          "employees.employeeRegisteredDesc",
          "Role: {role}, status: {status}",
          {
            role: roleLabel || item.employeeRole || "—",
            status: t("employees.active", "Active"),
          },
        ),
        roleLabel,
      };
    }

    default:
      return {
        title: item.actionTitle || t("employees.actionDefault", "Action"),
        description: item.description || "",
        roleLabel,
      };
  }
}

export default function EmployeeActivityView({
  employees,
  selectedEmployee,
  onClearSelectedEmployee,
  accountId = "organization",
  companyType,
}: EmployeeActivityViewProps) {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<EmployeeActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [employeeFilter, setEmployeeFilter] = useState<string>(
    selectedEmployee?.id ?? "all",
  );
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    setEmployeeFilter(selectedEmployee?.id ?? "all");
  }, [selectedEmployee]);

  const loadActivities = useCallback(async () => {
    setIsLoading(true);
    try {
      const merged: EmployeeActivityItem[] = [];
      const seenKeys = new Set<string>();
      const seenOrderActions = new Set<string>();

      const addUnique = (item: EmployeeActivityItem, orderNumberHint?: string) => {
        const orderRef = (
          orderNumberHint ||
          extractOrderRefFromText(item.description, item.entityId)
        )
          .trim()
          .toLowerCase();

        if (
          item.entityType === "Order" &&
          (item.actionType === "OrderCreated" ||
            item.actionType === "OrderAssigned")
        ) {
          const entityDedupeKey = `${item.actionType}:${(item.entityId || "").toLowerCase()}`;
          const orderNumDedupeKey = `${item.actionType}:num:${orderRef}`;
          if (
            (item.entityId && seenOrderActions.has(entityDedupeKey)) ||
            (orderRef && orderRef !== "—" && seenOrderActions.has(orderNumDedupeKey))
          ) {
            return;
          }
          if (item.entityId) seenOrderActions.add(entityDedupeKey);
          if (orderRef && orderRef !== "—") seenOrderActions.add(orderNumDedupeKey);
        }

        const key = `${item.employeeId}:${item.actionType}:${item.entityId ?? ""}:${item.createdAt.slice(0, 16)}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        merged.push(item);
      };

      const empById = new Map(employees.map((e) => [e.id, e]));
      const empByName = new Map(
        employees.map((e) => [e.name.trim().toLowerCase(), e]),
      );

      // 1. Fetch activity logs from backend API (/api/Employee/activity or /api/Orders/employee-activity)
      try {
        const apiLogs = await getEmployeeActivityLogs();
        for (const item of apiLogs) {
          addUnique(item);
        }
      } catch {
        // Fallback below
      }

      // 2. Enrich with live orders from backend so order actions are always visible with full details
      try {
        const orders =
          companyType === "supplier"
            ? await getSupplierOrders()
            : await getHorecaOrders();

        for (const order of orders) {
          const orderNum = order.orderNumber || order.orderId || order.id;
          const orderId = order.orderId || order.id;
          const placedAt =
            order.placedAt || order.creationDate || new Date().toISOString();
          const updatedAt = order.updatedAt || placedAt;
          const total =
            Number(order.finalPrice ?? order.totalAmount ?? order.totalPrice ?? 0) || 0;
          const formattedTotal =
            total > 0 ? ` — ${total.toLocaleString("ru-RU")} ֏` : "";

          if (
            companyType === "horeca" &&
            (order.createdByEmployeeId || order.createdByEmployeeName)
          ) {
            const matchedEmp =
              (order.createdByEmployeeId
                ? empById.get(order.createdByEmployeeId)
                : undefined) ||
              (order.createdByEmployeeName
                ? empByName.get(order.createdByEmployeeName.trim().toLowerCase())
                : undefined);

            const empId =
              matchedEmp?.id || order.createdByEmployeeId || "horeca-emp";
            const empName =
              matchedEmp?.name ||
              order.createdByEmployeeName ||
              "Purchasing Employee";

            addUnique(
              {
                id: `ord-create-${orderId}-${empId}`,
                organizationId: accountId,
                employeeId: empId,
                employeeName: empName,
                employeeEmail: matchedEmp?.email ?? null,
                employeeRole: matchedEmp?.role ?? "Purchasing Employee",
                actionType: "OrderCreated",
                actionTitle: "OrderCreated",
                description: `#${orderNum}${order.supplierName ? ` (${order.supplierName})` : ""}${formattedTotal}`,
                entityType: "Order",
                entityId: orderId,
                createdAt: placedAt,
              },
              orderNum,
            );
          }

          if (
            companyType === "supplier" &&
            (order.assignedEmployeeId || order.assignedEmployeeName)
          ) {
            const matchedEmp =
              (order.assignedEmployeeId
                ? empById.get(order.assignedEmployeeId)
                : undefined) ||
              (order.assignedEmployeeName
                ? empByName.get(order.assignedEmployeeName.trim().toLowerCase())
                : undefined);

            const empId =
              matchedEmp?.id || order.assignedEmployeeId || "supplier-emp";
            const empName =
              matchedEmp?.name ||
              order.assignedEmployeeName ||
              "Sales Manager";

            addUnique(
              {
                id: `ord-assign-${orderId}-${empId}`,
                organizationId: accountId,
                employeeId: empId,
                employeeName: empName,
                employeeEmail: matchedEmp?.email ?? null,
                employeeRole: matchedEmp?.role ?? "Sales Manager",
                actionType: "OrderAssigned",
                actionTitle: "OrderAssigned",
                description: `#${orderNum}${order.horecaName ? ` (${order.horecaName})` : ""}${formattedTotal}`,
                entityType: "Order",
                entityId: orderId,
                createdAt: updatedAt,
              },
              orderNum,
            );

            const normalizedStatus = normalizeBackendOrderStatus(order.status);
            if (normalizedStatus !== "New" && normalizedStatus !== "Draft") {
              addUnique(
                {
                  id: `ord-status-${orderId}-${normalizedStatus}`,
                  organizationId: accountId,
                  employeeId: empId,
                  employeeName: empName,
                  employeeEmail: matchedEmp?.email ?? null,
                  employeeRole: matchedEmp?.role ?? "Sales Manager",
                  actionType: "OrderStatusChanged",
                  actionTitle: "OrderStatusChanged",
                  description: `#${orderNum}${order.horecaName ? ` (${order.horecaName})` : ""}${formattedTotal}`,
                  entityType: "Order",
                  entityId: orderId,
                  createdAt: updatedAt,
                },
                orderNum,
              );
            }
          }
        }
      } catch {
        // ignore order enrichment failure
      }

      // 3. Ensure every employee has at least their current profile/status entry visible
      for (const emp of employees) {
        const hasAnyLog = merged.some(
          (l) =>
            l.employeeId === emp.id ||
            (emp.email &&
              l.employeeEmail?.toLowerCase() === emp.email.toLowerCase()),
        );

        if (emp.status === "On vacation" && emp.vacationStartDate) {
          addUnique({
            id: `emp-vacation-${emp.id}`,
            organizationId: accountId,
            employeeId: emp.id,
            employeeName: emp.name,
            employeeEmail: emp.email,
            employeeRole: emp.role,
            actionType: "EmployeeUpdated",
            actionTitle: "EmployeeUpdated",
            description: `${emp.vacationStartDate}|${emp.vacationEndDate || "—"}`,
            entityType: "Employee",
            entityId: emp.id,
            createdAt: new Date(emp.vacationStartDate).toISOString(),
          });
        } else if (!hasAnyLog) {
          addUnique({
            id: `emp-active-${emp.id}`,
            organizationId: accountId,
            employeeId: emp.id,
            employeeName: emp.name,
            employeeEmail: emp.email,
            employeeRole: emp.role,
            actionType: "EmployeeCreated",
            actionTitle: "EmployeeCreated",
            description: emp.role,
            entityType: "Employee",
            entityId: emp.id,
            createdAt: new Date().toISOString(),
          });
        }
      }

      merged.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      setLogs(merged);
    } finally {
      setIsLoading(false);
    }
  }, [accountId, companyType, employees]);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((item) => {
      if (employeeFilter !== "all") {
        const selectedEmp = employees.find((e) => e.id === employeeFilter);
        const matchesId = item.employeeId === employeeFilter;
        const matchesEmail =
          selectedEmp?.email &&
          item.employeeEmail?.toLowerCase() === selectedEmp.email.toLowerCase();
        const matchesName =
          selectedEmp?.name &&
          item.employeeName.trim().toLowerCase() ===
            selectedEmp.name.trim().toLowerCase();
        if (!matchesId && !matchesEmail && !matchesName) return false;
      }

      if (actionFilter !== "all") {
        if (actionFilter === "OrderStatusChanged") {
          if (
            item.actionType !== "OrderStatusChanged" &&
            item.actionType !== "PriceOfferSent" &&
            item.actionType !== "OrderCancelled"
          ) {
            return false;
          }
        } else if (actionFilter === "EmployeeUpdated") {
          if (
            item.actionType !== "EmployeeUpdated" &&
            item.actionType !== "EmployeeCreated"
          ) {
            return false;
          }
        } else if (item.actionType !== actionFilter) {
          return false;
        }
      }

      if (q) {
        const localized = localizeActivityDisplay(item, t);
        const haystack = [
          item.employeeName,
          item.employeeEmail,
          localized.roleLabel,
          localized.title,
          localized.description,
          item.entityId,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [logs, employeeFilter, actionFilter, searchQuery, employees, t]);

  const stats = useMemo(() => {
    const totalActions = filteredLogs.length;
    const orderActions = filteredLogs.filter(
      (l) =>
        l.actionType === "OrderCreated" ||
        l.actionType === "OrderAssigned" ||
        l.actionType === "OrderStatusChanged" ||
        l.actionType === "PriceOfferSent",
    ).length;
    const activeEmployeesCount = new Set(
      filteredLogs.map((l) => l.employeeId || l.employeeName),
    ).size;

    return { totalActions, orderActions, activeEmployeesCount };
  }, [filteredLogs]);

  const orderPathPrefix =
    companyType === "supplier" ? "/supplier/orders" : "/horeca/orders";

  const activeEmployeeObj = useMemo(
    () =>
      employeeFilter !== "all"
        ? employees.find((e) => e.id === employeeFilter) ?? selectedEmployee
        : null,
    [employeeFilter, employees, selectedEmployee],
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Selected employee filter banner */}
      {activeEmployeeObj ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-slate-700">
          <span>
            {t("employees.activityLogForEmployee", {
              name: activeEmployeeObj.name,
            })}
          </span>
          <button
            type="button"
            onClick={() => {
              setEmployeeFilter("all");
              onClearSelectedEmployee?.();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("employees.clearEmployeeFilter")}</span>
          </button>
        </div>
      ) : null}

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            {t("employees.activityTotalRecords")}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {stats.totalActions}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            {t("employees.activityOrderActions")}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-primary">
            {stats.orderActions}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            {t("employees.activityInvolvedEmployees")}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-500">
            {stats.activeEmployeesCount}
          </p>
        </div>
      </div>

      {/* Main table card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Filters bar */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 sm:grid-cols-12 sm:px-6">
          <div className="relative sm:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("employees.activitySearchPlaceholder")}
              className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="relative sm:col-span-3">
            <select
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                if (e.target.value === "all") {
                  onClearSelectedEmployee?.();
                }
              }}
              aria-label={t("employees.allEmployees")}
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            >
              <option value="all">
                {t("employees.allEmployees")} ({employees.length})
              </option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({localizeRoleName(emp.role, t)})
                </option>
              ))}
            </select>
          </div>

          <div className="relative sm:col-span-3">
            <div className="relative">
              <Filter
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                aria-label={t("employees.allActionTypes")}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2 pl-8 pr-3 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              >
                <option value="all">{t("employees.allActionTypes")}</option>
                <option value="Login">{t("employees.actionLogin")}</option>
                {companyType === "horeca" ? (
                  <option value="OrderCreated">
                    {t("employees.actionOrderCreated")}
                  </option>
                ) : (
                  <option value="OrderAssigned">
                    {t("employees.actionOrderAssigned")}
                  </option>
                )}
                <option value="OrderStatusChanged">
                  {t("employees.actionOrderStatusChanged")}
                </option>
                <option value="EmployeeUpdated">
                  {t("employees.actionProfileStatus")}
                </option>
              </select>
            </div>
          </div>

          <div className="flex sm:col-span-1">
            <button
              type="button"
              onClick={() => void loadActivities()}
              disabled={isLoading}
              title={t("employees.refreshLog")}
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-slate-700 transition hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Activity list */}
        <div>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <RefreshCw className="h-5 w-5 animate-spin text-primary" />
              <span>{t("employees.loadingActivityLog")}</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <Activity className="h-8 w-8 text-slate-400" />
              <p className="text-sm font-medium text-slate-700">
                {t("employees.noActivitiesFound")}
              </p>
              <p className="max-w-sm text-xs text-slate-500">
                {t("employees.noActivitiesHint")}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((item) => {
                const badge = getActionBadgeMeta(item.actionType, t);
                const BadgeIcon = badge.icon;
                const localized = localizeActivityDisplay(item, t);
                const isOrderEntity =
                  item.entityType === "Order" && Boolean(item.entityId);

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2.5 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${badge.badgeClass}`}
                      >
                        <BadgeIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {item.employeeName}
                          </span>
                          {localized.roleLabel ? (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              {localized.roleLabel}
                            </span>
                          ) : null}
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {localized.title}
                        </p>
                        {localized.description ? (
                          <p className="mt-0.5 text-xs text-slate-600">
                            {localized.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:flex-col sm:items-end sm:justify-center sm:pl-0">
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{formatActivityDate(item.createdAt)}</span>
                      </div>

                      {isOrderEntity ? (
                        <Link
                          to={`${orderPathPrefix}/${item.entityId}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-primary transition hover:border-primary/40 hover:bg-primary/10"
                        >
                          <span>{t("employees.openOrder")}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
