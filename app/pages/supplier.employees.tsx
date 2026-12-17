import { Activity, CalendarClock, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import {
  DeleteEmployeeModal,
  EmployeeActivityView,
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
type EmployeesPageTab = "employees" | "activity";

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
  const [activeTab, setActiveTab] = useState<EmployeesPageTab>("employees");
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState<SupplierEmployee>();
  const [employeeOnVacation, setEmployeeOnVacation] =
    useState<SupplierEmployee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] =
    useState<SupplierEmployee | null>(null);
  const [employeeForActivity, setEmployeeForActivity] =
    useState<SupplierEmployee | null>(null);

  const columns: TableColumn<SupplierEmployee>[] = useMemo(
    () => [
      {
        id: "employee",
        header: t("employees.fullName"),
        cell: (employee) => (
          <div>
            <p className="font-semibold text-slate-900">{employee.name}</p>
            <p className="mt-0.5 text-xs text-slate-500">{employee.email}</p>
          </div>
        ),
      },
      { id: "role", header: t("employees.role"), cell: (employee) => employee.role },
      { id: "location", header: t("common.address"), cell: (employee) => employee.location },
      {
        id: "status",
        header: t("employees.status"),
        cell: (employee) => (
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
              employee.status === "Active"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {employee.status === "Active" ? t("employees.active") : t("employees.onVacation")}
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
      window.alert(t("employees.alreadyExists"));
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

  const tabsBar = (
    <div
      role="tablist"
      aria-label={t("employees.title")}
      className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "employees"}
        onClick={() => setActiveTab("employees")}
        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
          activeTab === "employees"
            ? "bg-primary text-primary-content shadow-xs"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        }`}
      >
        <Users className="h-4 w-4" aria-hidden="true" />
        <span>{t("employees.employeesTab")}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "activity"}
        onClick={() => setActiveTab("activity")}
        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
          activeTab === "activity"
            ? "bg-primary text-primary-content shadow-xs"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        }`}
      >
        <Activity className="h-4 w-4" aria-hidden="true" />
        <span>{t("employees.activityLog")}</span>
      </button>
    </div>
  );

  return (
    <DashboardTableContent>
      {activeTab === "employees" ? (
        <TableLayout
          title={t("employees.title")}
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          primaryAction={
            <button
              type="button"
              onClick={() => setIsEmployeeModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-content transition hover:brightness-95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t("employees.addEmployee")}
            </button>
          }
          additionalContent={tabsBar}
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
              label: t("employees.viewEmployeeActivity"),
              icon: <Activity aria-hidden="true" />,
              onClick: (employee) => {
                setEmployeeForActivity(employee);
                setActiveTab("activity");
              },
            },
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
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                  {t("employees.activityLogTitle")}
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">
                  {t("employees.activityLogDescription")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setIsEmployeeModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-content transition hover:brightness-95"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("employees.addEmployee")}
              </button>
            </div>
          </div>

          <div>{tabsBar}</div>

          <EmployeeActivityView
            employees={employees}
            selectedEmployee={employeeForActivity}
            onClearSelectedEmployee={() => setEmployeeForActivity(null)}
            accountId={accountId}
            companyType="supplier"
          />
        </div>
      )}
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
