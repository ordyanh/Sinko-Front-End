import { CalendarClock, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import {
  DeleteEmployeeModal,
  EmployeeFormModal,
  EmployeeVacationModal,
  type EmployeeFormValues,
  type ManagedEmployee,
  type VacationFormValues,
} from "~/features/employee-management";
import {
  DashboardTableContent,
  TableLayout,
  type TableColumn,
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "~/shared/ui";
import {
  createEmployeeId,
  deleteEmployee as deleteStoredEmployee,
  getEmployeesForAccount,
  getLoggedInUser,
  saveEmployee as saveStoredEmployee,
} from "~/shared/lib/indexed-db";
import { useTranslation } from "~/shared/lib/i18n";

type SupplierEmployee = ManagedEmployee;

function getSupplierEmployeeSearchFilters(
  employees: SupplierEmployee[],
  t: (key: string, fallback?: string) => string,
): SearchFilterDefinition[] {
  return [
    {
      id: "status",
      label: t("employees.status", "Status"),
      options: Array.from(new Set(employees.map((employee) => employee.status))).map(
        (status) => ({
          value: status,
          label: status === "Active" ? t("employees.active", status) : t("employees.onVacation", status),
        }),
      ),
    },
    {
      id: "location",
      label: t("employees.location", "Location"),
      options: Array.from(new Set(employees.map((employee) => employee.location))).map(
        (location) => ({ value: location, label: location }),
      ),
    },
    {
      id: "role",
      label: t("employees.role", "Role"),
      options: Array.from(new Set(employees.map((employee) => employee.role))).map(
        (role) => ({ value: role, label: role }),
      ),
    },
  ];
}

export default function SupplierEmployeesPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [employees, setEmployees] = useState<SupplierEmployee[]>([]);
  const [accountId, setAccountId] = useState<string>();
  const [searchValue, setSearchValue] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>(
    [],
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState<SupplierEmployee>();
  const [employeeOnVacation, setEmployeeOnVacation] =
    useState<SupplierEmployee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] =
    useState<SupplierEmployee | null>(null);

  const columns: TableColumn<SupplierEmployee>[] = useMemo(
    () => [
      {
        id: "employee",
        header: t("employees.fullName"),
        cell: (employee) => (
          <div>
            <p className="font-semibold text-[#22252e]">{employee.name}</p>
            <p className="mt-0.5 text-xs text-[#5e6270]">{employee.email}</p>
          </div>
        ),
      },
      {
        id: "role",
        header: t("employees.role"),
        cell: (employee) => (
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
              String(employee.role).toLowerCase().includes("warehouse")
                ? "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]"
                : "border-[#c7dbfd] bg-[#eff6ff] text-[#2563eb]"
            }`}
          >
            {employee.role}
          </span>
        ),
      },
      { id: "location", header: t("common.address"), cell: (employee) => employee.location },
      {
        id: "status",
        header: t("employees.status"),
        cell: (employee) => (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              employee.status === "Active"
                ? "border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]"
                : "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                employee.status === "Active" ? "bg-[#15803d]" : "bg-[#d97706]"
              }`}
              aria-hidden="true"
            />
            {employee.status === "Active"
              ? t("employees.active")
              : `${t("employees.onVacation")}${employee.vacationEndDate ? ` (${employee.vacationEndDate})` : ""}`}
          </span>
        ),
      },
    ],
    [t],
  );

  const supplierEmployeeSearchFilters = useMemo(
    () => getSupplierEmployeeSearchFilters(employees, t),
    [employees, t],
  );

  useEffect(() => {
    let isActive = true;

    void (async () => {
      const user = await getLoggedInUser();
      if (!isActive || user?.role !== "supplier") return;

      const storedEmployees = await getEmployeesForAccount(user.id);
      if (!isActive) return;

      setAccountId(user.id);
      setEmployees(storedEmployees);
    })();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (searchParams.get("create") !== "true") return;

    setEmployeeToEdit(undefined);
    setIsEmployeeModalOpen(true);
    setSearchParams((params) => {
      params.delete("create");
      return params;
    }, { replace: true });
  }, [searchParams, setSearchParams]);

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const filteredEmployees = employees.filter((employee) => {
    const matchesSearch = [
      employee.id,
      employee.name,
      employee.email,
      employee.role,
      employee.location,
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearchValue);
    const employeeValue = (filter: SearchFilterValue) => {
      if (filter.filterId === "status") return employee.status;
      if (filter.filterId === "location") return employee.location;
      return employee.role;
    };
    const matchesFilters = selectedFilters.every((filter) => {
      const doesMatch = employeeValue(filter) === filter.value;

      return filter.operator === "is" ? doesMatch : !doesMatch;
    });

    return matchesSearch && matchesFilters;
  });
  const visibleEmployees = filteredEmployees.slice(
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

  function closeEmployeeModal() {
    setIsEmployeeModalOpen(false);
    setEmployeeToEdit(undefined);
  }

  async function saveEmployee(values: EmployeeFormValues) {
    if (!accountId) return;

    const normalizedEmail = values.email.trim().toLowerCase();
    const duplicate = employees.find(
      (e) => e.email.trim().toLowerCase() === normalizedEmail && e.id !== employeeToEdit?.id,
    );
    if (duplicate) {
      window.alert("An employee with this email address already exists.");
      return;
    }

    const name = `${values.firstName} ${values.lastName}`;
    const employee: SupplierEmployee = {
      id: employeeToEdit?.id ?? createEmployeeId(),
      name,
      email: values.email.trim(),
      phoneNumber: values.phoneNumber?.trim() || undefined,
      role: values.role,
      location: values.location,
      status: employeeToEdit?.status ?? "Active",
      vacationStartDate: employeeToEdit?.vacationStartDate,
      vacationEndDate: employeeToEdit?.vacationEndDate,
    };

    try {
      const saved = await saveStoredEmployee({ ...employee, accountId, accountRole: "supplier" });
      const finalEmployee = saved ? { ...employee, id: saved.id } : employee;
      setEmployees((currentEmployees) =>
        employeeToEdit
          ? currentEmployees.map((currentEmployee) =>
              currentEmployee.id === employee.id ? finalEmployee : currentEmployee,
            )
          : [...currentEmployees.filter((e) => e.email.trim().toLowerCase() !== normalizedEmail), finalEmployee],
      );
      setPage(1);
      closeEmployeeModal();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save employee.";
      window.alert(message);
    }
  }

  async function saveVacation({ startDate, endDate }: VacationFormValues) {
    if (!employeeOnVacation || !accountId) return;

    const employee = {
      ...employeeOnVacation,
      status: "On vacation" as const,
      vacationStartDate: startDate,
      vacationEndDate: endDate,
    };
    const saved = await saveStoredEmployee({ ...employee, accountId, accountRole: "supplier" });
    const finalEmployee = saved ? { ...employee, id: saved.id } : employee;
    setEmployees((currentEmployees) =>
      currentEmployees.map((currentEmployee) =>
        currentEmployee.id === employee.id || currentEmployee.id === employeeOnVacation.id
          ? finalEmployee
          : currentEmployee,
      ),
    );
    setEmployeeOnVacation(null);
  }

  async function deleteEmployee() {
    if (!employeeToDelete || !accountId) return;

    await deleteStoredEmployee(accountId, employeeToDelete.id);
    setEmployees((currentEmployees) =>
      currentEmployees.filter((employee) => employee.id !== employeeToDelete.id),
    );
    setEmployeeToDelete(null);
    setPage(1);
  }

  return (
    <DashboardTableContent>
      <TableLayout
        title={t("employees.title")}
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        additionalContent={
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-[20px] border border-[#c7dbfd] bg-[#eff6ff] px-5 py-4 shadow-[0_4px_14px_rgba(37,99,235,0.06)]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">SalesManager</p>
                <p className="mt-0.5 text-xs text-[#2563eb]">{t("nav.orders")} · {t("nav.promotions")} · {t("nav.customers")}</p>
              </div>
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-white px-2.5 text-xs font-extrabold text-[#1d4ed8] shadow-[0_2px_8px_rgba(15,23,42,0.06)] tabular-nums">
                {employees.filter((e) => !String(e.role).toLowerCase().includes("warehouse")).length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[20px] border border-[#ddd6fe] bg-[#f5f3ff] px-5 py-4 shadow-[0_4px_14px_rgba(109,40,217,0.06)]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d28d9]">WarehouseManager</p>
                <p className="mt-0.5 text-xs text-[#7c3aed]">Preparing → Shipped → Delivered · CSV</p>
              </div>
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-white px-2.5 text-xs font-extrabold text-[#6d28d9] shadow-[0_2px_8px_rgba(15,23,42,0.06)] tabular-nums">
                {employees.filter((e) => String(e.role).toLowerCase().includes("warehouse")).length}
              </span>
            </div>
          </div>
        }
        primaryAction={
          <button
            type="button"
            onClick={() => setIsEmployeeModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:brightness-95"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("employees.addEmployee")}
          </button>
        }
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t("employees.searchPlaceholder")}
        searchFilters={supplierEmployeeSearchFilters}
        selectedSearchFilters={selectedFilters}
        onSelectedSearchFiltersChange={handleSelectedFiltersChange}
        columns={columns}
        rows={visibleEmployees}
        getRowKey={(employee) => employee.id}
        rowActions={[
          {
            label: t("common.edit"),
            icon: <Pencil aria-hidden="true" />,
            onClick: (employee) => {
              setEmployeeToEdit(employee);
              setIsEmployeeModalOpen(true);
            },
          },
          {
            label: t("employees.setVacation"),
            icon: <CalendarClock aria-hidden="true" />,
            onClick: setEmployeeOnVacation,
          },
          {
            label: t("common.delete"),
            icon: <Trash2 aria-hidden="true" />,
            variant: "danger",
            onClick: setEmployeeToDelete,
          },
        ]}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        totalCount={filteredEmployees.length}
        emptyMessage={t("common.noResults")}
      />
      {isEmployeeModalOpen ? (
        <EmployeeFormModal
          key={employeeToEdit?.id ?? "new"}
          employee={employeeToEdit}
          companyType="supplier"
          isOpen
          onClose={closeEmployeeModal}
          onSave={saveEmployee}
        />
      ) : null}
      {employeeOnVacation ? (
        <EmployeeVacationModal
          key={employeeOnVacation.id}
          employee={employeeOnVacation}
          isOpen
          onClose={() => setEmployeeOnVacation(null)}
          onSave={saveVacation}
        />
      ) : null}
      {employeeToDelete ? (
        <DeleteEmployeeModal
          employee={employeeToDelete}
          isOpen
          onClose={() => setEmployeeToDelete(null)}
          onConfirm={deleteEmployee}
        />
      ) : null}
    </DashboardTableContent>
  );
}
