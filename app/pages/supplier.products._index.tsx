import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Package,
  Plus,
  Power,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  DashboardTableContent,
  TableLayout,
  type TableColumn,
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "~/shared/ui";
import Modal from "~/shared/ui/modal";
import {
  formatLocalizedCurrency,
  getLocalizedCategoryName,
  getLocalizedUnitName,
  useTranslation,
} from "~/shared/lib/i18n";
import {
  deleteSupplierProduct,
  getLoggedInUser,
  getSupplierCategories,
  getSupplierProducts,
  saveSupplierProduct,
  type StoredSupplierProduct,
  type SupplierProductStatus,
} from "~/shared/lib/indexed-db";
import {
  analyzeProductsExcel,
  importProductsExcel,
  confirmProductsImport,
  type ProductImportPreviewDto,
  type ExcelColumnInfoDto,
  type ExcelColumnMappingDto,
} from "~/shared/api/products";

type SupplierProduct = {
  id: string;
  name: string;
  category: string;
  categoryNames: string[];
  createdAt: string;
  price: number;
  sellingOptions: Array<{
    id: string;
    quantity: number;
    unitType: string;
    piecesPerPackage?: number;
    customUnit?: string;
    price: number;
    minimumOrderQuantity: number;
  }>;
  code?: string;
  image: string;
  status: SupplierProductStatus;
  storedProduct: StoredSupplierProduct;
};

type CatalogNotice = {
  title: string;
  description: string;
};

const productStatusDotColors: Record<string, string> = {
  Active: "bg-[#15803d]",
  Draft: "bg-[#0284c7]",
  Unlisted: "bg-[#d97706]",
  Inactive: "bg-[#6b7280]",
};

export default function SupplierProductsPage() {
  const { t, language } = useTranslation();
  const formatAmd = (value: number) => formatLocalizedCurrency(value, language);
  const navigate = useNavigate();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [products, setProducts] = useState<SupplierProduct[]>([]);

  const formatProductCategory = (product: SupplierProduct) =>
    product.categoryNames.length > 0
      ? product.categoryNames.map((c) => getLocalizedCategoryName(c, t)).join(", ")
      : t("products.noCategory");

  const formatSellingOptionLabel = (option: SupplierProduct["sellingOptions"][number]) => {
    const unitLabel =
      option.unitType === "Custom selling unit"
        ? option.customUnit || t("products.customUnit")
        : getLocalizedUnitName(option.unitType, t);
    const pcsSuffix =
      option.unitType === "Package" && option.piecesPerPackage
        ? ` (${option.piecesPerPackage} ${t("products.pcsShort")})`
        : "";
    return `${option.quantity} ${unitLabel}${pcsSuffix}`;
  };

  const columns: TableColumn<SupplierProduct>[] = [
    {
      id: "product",
      header: t("cart.item"),
      cell: (product) => (
        <div className="flex items-center gap-3.5">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-11 w-11 rounded-[12px] bg-[#f7f8fa] object-contain p-1 ring-1 ring-[#eef0f5]"
            />
          ) : (
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[#f7f8fa] text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-[#22252e]">
              {product.name}
            </p>
            <p className="mt-0.5 text-xs text-[#5e6270]">{product.id}</p>
          </div>
        </div>
      ),
    },
    {
      id: "category",
      header: t("products.category"),
      cell: (product) => formatProductCategory(product),
    },
    {
      id: "selling-options",
      header: t("products.packaging"),
      cell: (product) => (
        <div className="space-y-1 py-0.5">
          {product.sellingOptions.map((option) => (
            <p key={option.id} className="text-xs text-[#5e6270]">
              <span className="font-semibold text-[#22252e]">
                {formatSellingOptionLabel(option)}
              </span>
              <span className="ml-1.5 tabular-nums">{formatAmd(option.price)}</span>
              <span className="ml-1.5 text-[#8a8f9e]">
                {t("products.minShort")} {option.minimumOrderQuantity}
              </span>
            </p>
          ))}
        </div>
      ),
    },
    {
      id: "product-code",
      header: "SKU",
      cell: (product) => (
        <span className="font-mono text-xs text-[#5e6270]">{product.code ?? "—"}</span>
      ),
    },
    {
      id: "status",
      header: t("common.status"),
      cell: (product) => (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void handleToggleProductStatus(product);
          }}
          title={product.status === "Active" ? t("products.unlist") : t("products.listProduct")}
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition ${
            product.status === "Active"
              ? "bg-[#ecfdf3] text-[#15803d] hover:brightness-95"
              : product.status === "Unlisted"
                ? "bg-[#fffbeb] text-[#b45309] hover:brightness-95"
                : product.status === "Draft"
                  ? "bg-[#eff6ff] text-[#1d4ed8] hover:brightness-95"
                  : "bg-[#f2f4f8] text-[#5e6270] hover:brightness-95"
          }`}
        >
          {product.status === "Active"
            ? t("products.active")
            : product.status === "Unlisted"
              ? t("products.unlisted")
              : product.status === "Draft"
                ? t("products.draft")
                : t("products.inactive")}
        </button>
      ),
    },
  ];
  const [searchValue, setSearchValue] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>(
    [],
  );
  const [createdDate, setCreatedDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importStep, setImportStep] = useState<"upload" | "mapping" | "preview">("upload");
  const [availableColumns, setAvailableColumns] = useState<ExcelColumnInfoDto[]>([]);
  const [columnMapping, setColumnMapping] = useState<ExcelColumnMappingDto>({});
  const [totalFileRows, setTotalFileRows] = useState(0);
  const [importPreviewData, setImportPreviewData] = useState<ProductImportPreviewDto[]>([]);
  const [isImportLoading, setIsImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importMessageVisible, setImportMessageVisible] = useState(false);
  const [catalogNotice, setCatalogNotice] = useState<CatalogNotice | null>(null);
  const [productToDelete, setProductToDelete] = useState<SupplierProduct | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  const supplierProductSearchFilters: SearchFilterDefinition[] = [
    {
      id: "status",
      label: t("common.status"),
      options: [
        { value: "Active", label: t("products.active") },
        { value: "Unlisted", label: t("products.unlisted") },
        { value: "Inactive", label: t("products.inactive") },
        { value: "Draft", label: t("products.draft") },
      ],
    },
    {
      id: "category",
      label: t("products.category"),
      options: Array.from(new Set(products.map((product) => product.category))).map(
        (category) => ({
          value: category,
          label:
            category === "Uncategorized"
              ? t("products.noCategory")
              : category
                  .split(", ")
                  .map((c) => getLocalizedCategoryName(c, t))
                  .join(", "),
        }),
      ),
    },
  ];

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      const currentAccountId = user?.id || "supplier";
      if (!isCurrent) return;
      setAccountId(currentAccountId);
      setUserRole(user?.userRole ?? null);

      try {
        const [storedProducts, categories] = await Promise.all([
          getSupplierProducts(currentAccountId),
          getSupplierCategories(currentAccountId),
        ]);
        if (!isCurrent) return;

        const categoriesById = new Map(categories.map((category) => [category.id, category.name]));
        setProducts(
          storedProducts.map((product) => {
            const categoryNames = (product.categoryIds || [])
              .map((id) => categoriesById.get(id))
              .filter((c): c is string => Boolean(c));
            return {
              id: product.id,
              name: product.name,
              category: categoryNames.join(", ") || "Uncategorized",
              categoryNames,
              createdAt: product.createdAt || "",
              price: (product.sellingOptions && product.sellingOptions[0]?.price) ?? 0,
              sellingOptions: (product.sellingOptions || []).map((option, idx) => ({
                id: option.id || `${product.id}-opt-${idx}`,
                quantity: option.quantity,
                unitType: option.unitType,
                piecesPerPackage: option.piecesPerPackage,
                customUnit: option.customUnit,
                price: option.price,
                minimumOrderQuantity: option.minimumOrderQuantity,
              })),
              code: product.code,
              image: product.imageUrl ?? "",
              status: product.status,
              storedProduct: product,
            };
          }),
        );
      } catch (err) {
        console.error("Failed to load supplier products:", err);
        if (isCurrent) {
          setCatalogNotice({
            title: "__PRODUCTS_UNAVAILABLE__",
            description: "__PRODUCTS_UNAVAILABLE__",
          });
        }
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, []);

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    const matchesSearch = [
      product.id,
      product.name,
      product.category,
      formatProductCategory(product),
      product.code ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearchValue);
    const matchesFilters = selectedFilters.every((filter) => {
      const productValue =
        filter.filterId === "status" ? product.status : product.category;
      const doesMatch = productValue === filter.value;

      return filter.operator === "is" ? doesMatch : !doesMatch;
    });
    const matchesCreatedDate =
      !createdDate || product.createdAt === createdDate;

    return matchesSearch && matchesFilters && matchesCreatedDate;
  });

  const visibleProducts = filteredProducts.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

    if (page > lastPage) setPage(lastPage);
  }, [filteredProducts.length, page, pageSize]);

  function handleSearchChange(value: string) {
    setSearchValue(value);
    setPage(1);
  }

  function handleSelectedFiltersChange(filters: SearchFilterValue[]) {
    setSelectedFilters(filters);
    setPage(1);
  }

  function handleCreatedDateChange(value: string) {
    setCreatedDate(value);
    setPage(1);
  }

  function closeImportModal() {
    setIsImportModalOpen(false);
    setSelectedFile(null);
    setAvailableColumns([]);
    setColumnMapping({});
    setTotalFileRows(0);
    setImportPreviewData([]);
    setImportError(null);
    setImportStep("upload");
  }

  async function handleAnalyzeFile() {
    if (!selectedFile) return;
    setIsImportLoading(true);
    setImportError(null);
    try {
      const analysis = await analyzeProductsExcel(selectedFile);
      if (!analysis.availableColumns || analysis.availableColumns.length === 0) {
        setImportError(t("products.importNoDataError"));
        return;
      }
      setAvailableColumns(analysis.availableColumns);
      setColumnMapping(analysis.suggestedMapping || {});
      setTotalFileRows(analysis.totalDataRows || 0);
      setImportPreviewData(analysis.initialPreview || []);
      setImportStep("mapping");
    } catch (err: any) {
      console.error("Import analyze error:", err);
      setImportError(err.message || t("products.importFileFormatError"));
    } finally {
      setIsImportLoading(false);
    }
  }

  async function handleApplyMapping() {
    if (!selectedFile) return;
    if (!columnMapping.nameColumn || !columnMapping.priceColumn) {
      setImportError(t("products.importRequiredFieldsError"));
      return;
    }
    setIsImportLoading(true);
    setImportError(null);
    try {
      const preview = await importProductsExcel(selectedFile, columnMapping);
      if (!preview || preview.length === 0) {
        setImportError(t("products.importMappingFailedError"));
        return;
      }
      setImportPreviewData(preview);
      setImportStep("preview");
    } catch (err: any) {
      console.error("Import mapping preview error:", err);
      setImportError(err.message || t("products.importProcessError"));
    } finally {
      setIsImportLoading(false);
    }
  }

  async function handleStartImport() {
    const validItems = importPreviewData.filter((p) => p.isValid);
    if (validItems.length === 0) return;
    setIsImportLoading(true);
    setImportError(null);
    try {
      await confirmProductsImport(validItems);
      if (accountId) {
        const [storedProducts, categories] = await Promise.all([
          getSupplierProducts(accountId),
          getSupplierCategories(accountId),
        ]);
        const categoriesById = new Map(categories.map((c) => [c.id, c.name]));
        setProducts(
          storedProducts.map((product) => {
            const categoryNames = (product.categoryIds || [])
              .map((id) => categoriesById.get(id))
              .filter((c): c is string => Boolean(c));
            return {
              id: product.id,
              name: product.name,
              category: categoryNames.join(", ") || "Uncategorized",
              categoryNames,
              createdAt: product.createdAt || "",
              price: (product.sellingOptions && product.sellingOptions[0]?.price) ?? 0,
              sellingOptions: (product.sellingOptions || []).map((option, idx) => ({
                id: option.id || `${product.id}-opt-${idx}`,
                quantity: option.quantity,
                unitType: option.unitType,
                piecesPerPackage: option.piecesPerPackage,
                customUnit: option.customUnit,
                price: option.price,
                minimumOrderQuantity: option.minimumOrderQuantity,
              })),
              code: product.code,
              image: product.imageUrl ?? "",
              status: product.status,
              storedProduct: product,
            };
          }),
        );
      }
      setImportMessageVisible(true);
      closeImportModal();
    } catch (err: any) {
      console.error("Confirm import error:", err);
      setImportError(err.message || t("products.importConfirmError"));
    } finally {
      setIsImportLoading(false);
    }
  }

  async function handleToggleProductStatus(product: SupplierProduct) {
    if (!accountId) return;

    const nextStatus: SupplierProductStatus =
      product.status === "Active" ? "Unlisted" : "Active";
    try {
      await saveSupplierProduct({ ...product.storedProduct, status: nextStatus });
      setProducts((currentProducts) =>
        currentProducts.map((currentProduct) =>
          currentProduct.id === product.id
            ? {
                ...currentProduct,
                status: nextStatus,
                storedProduct: { ...currentProduct.storedProduct, status: nextStatus },
              }
            : currentProduct,
        ),
      );
      setCatalogNotice({
        title:
          nextStatus === "Active"
            ? t("products.nowActiveTitle", { name: product.name })
            : t("products.nowUnlistedTitle", { name: product.name }),
        description:
          nextStatus === "Active"
            ? t("products.nowActiveDesc")
            : t("products.nowUnlistedDesc"),
      });
    } catch {
      setCatalogNotice({
        title: t("products.statusNotSaved"),
        description: t("products.statusNotSavedDesc"),
      });
    }
  }

  function closeDeleteModal() {
    setProductToDelete(null);
  }

  async function handleDeleteProduct() {
    if (!productToDelete || !accountId) return;

    try {
      await deleteSupplierProduct(accountId, productToDelete.id);
      setProducts((currentProducts) =>
        currentProducts.filter((product) => product.id !== productToDelete.id),
      );
      setCatalogNotice({
        title: t("products.productDeleted"),
        description: productToDelete.name,
      });
      closeDeleteModal();
    } catch {
      setCatalogNotice({
        title: t("products.productDeleteError"),
        description: t("products.productDeleteErrorDesc"),
      });
    }
  }

  function handleDownloadSample() {
    const sample =
      "name,category,price,productCode\nOrganic Citrus Mix,Fresh Produce,18.50,OCM-204\n";
    const downloadUrl = URL.createObjectURL(
      new Blob([sample], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "products-import-sample.csv";
    link.click();
    URL.revokeObjectURL(downloadUrl);
  }

  const activeStatus =
    selectedFilters.find((f) => f.filterId === "status" && f.operator === "is")?.value ?? "All";

  const statusFilterBar = (
    <div className="flex flex-wrap items-center gap-2">
      {(["All", "Active", "Draft", "Unlisted", "Inactive"] as const).map((statusTab) => {
        const isActive = activeStatus === statusTab;
        const count =
          statusTab === "All"
            ? products.length
            : products.filter((p) => p.status === statusTab).length;
        const label =
          statusTab === "All"
            ? t("common.all", "All")
            : statusTab === "Active"
              ? t("products.active")
              : statusTab === "Draft"
                ? t("products.draft")
                : statusTab === "Unlisted"
                  ? t("products.unlisted")
                  : t("products.inactive");

        return (
          <button
            key={statusTab}
            type="button"
            onClick={() => {
              setSelectedFilters((current) => {
                const withoutStatus = current.filter((f) => f.filterId !== "status");
                if (statusTab === "All") return withoutStatus;
                return [
                  ...withoutStatus,
                  {
                    id: `quick-product-status-${statusTab}`,
                    filterId: "status",
                    operator: "is",
                    value: statusTab,
                  },
                ];
              });
              setPage(1);
            }}
            className={`inline-flex min-h-8 shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              isActive
                ? "border-primary bg-primary text-primary-content shadow-[0_6px_16px_rgba(37,99,235,0.22)]"
                : "border-[#e6e8ee] bg-white text-[#3f4451] hover:border-[#cfd5e2] hover:bg-[#f7f8fa]"
            }`}
          >
            {statusTab !== "All" ? (
              <span
                className={`h-2 w-2 rounded-full ${
                  isActive ? "bg-primary-content" : productStatusDotColors[statusTab] ?? "bg-[#8a8f9e]"
                }`}
                aria-hidden="true"
              />
            ) : null}
            <span>{label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                isActive ? "bg-white/20 text-primary-content" : "bg-[#f2f4f8] text-[#5e6270]"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <DashboardTableContent>
      <TableLayout
        title={t("nav.products")}
        icon={<Package className="h-5 w-5" aria-hidden="true" />}
        primaryAction={
          <button
            type="button"
            onClick={() => navigate("/supplier/products/new")}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:brightness-95"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("dashboard.addProduct")}
          </button>
        }
        secondaryActions={
          userRole !== "SalesManager" ? (
            <button
              type="button"
              onClick={() => {
                setImportStep("upload");
                setIsImportModalOpen(true);
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
            >
              <Upload className="h-4 w-4 shrink-0 text-[#5e6270]" aria-hidden="true" />
              {t("products.importExcelTitle")}
            </button>
          ) : undefined
        }
        additionalContent={
          importMessageVisible || catalogNotice ? (
            <div className="flex flex-col gap-3">
              {catalogNotice ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[20px] border border-[#bae6fd] bg-[#f0f9ff] px-5 py-3.5 text-[#0c4a6e]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0284c7]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {catalogNotice.title === "__PRODUCTS_UNAVAILABLE__"
                        ? t("products.productsUnavailable")
                        : catalogNotice.title}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#0369a1]">
                      {catalogNotice.description === "__PRODUCTS_UNAVAILABLE__"
                        ? t("products.productsUnavailable")
                        : catalogNotice.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCatalogNotice(null)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0369a1] transition hover:bg-[#e0f2fe]"
                    aria-label={t("common.dismiss")}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
              {importMessageVisible ? (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-[20px] border border-[#bbf7d0] bg-[#ecfdf3] px-5 py-3.5 text-[#14532d]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{t("products.importStarted")}</p>
                    <p className="mt-0.5 text-[13px] text-[#15803d]">
                      {t("products.importUploadDesc")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImportMessageVisible(false)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#15803d] transition hover:bg-[#dcfce7]"
                    aria-label={t("common.dismiss")}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          ) : undefined
        }
        filterBar={statusFilterBar}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t("products.searchPlaceholder")}
        searchFilters={supplierProductSearchFilters}
        selectedSearchFilters={selectedFilters}
        onSelectedSearchFiltersChange={handleSelectedFiltersChange}
        dateFilterValue={createdDate}
        onDateFilterChange={handleCreatedDateChange}
        dateFilterLabel={t("products.createdDate")}
        columns={columns}
        rows={visibleProducts}
        getRowKey={(product) => product.id}
        rowLink={(product) => `/supplier/products/${product.id}`}
        rowActions={[
          {
            label: (product) =>
              product.status === "Active" ? t("products.unlist") : t("products.listProduct"),
            icon: <Power aria-hidden="true" />,
            onClick: handleToggleProductStatus,
          },
          ...(userRole !== "SalesManager"
            ? [
                {
                  label: t("common.delete"),
                  icon: <Trash2 aria-hidden="true" />,
                  variant: "danger" as const,
                  onClick: setProductToDelete,
                },
              ]
            : []),
        ]}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        totalCount={filteredProducts.length}
        emptyMessage={t("common.noResults")}
      />

      <Modal
        isOpen={isImportModalOpen}
        title={
          importStep === "upload"
            ? t("products.importExcelTitle")
            : importStep === "mapping"
            ? t("products.importMappingTitle")
            : t("products.importPreviewTitle")
        }
        description={
          importStep === "upload"
            ? t("products.importUploadDesc")
            : importStep === "mapping"
            ? t("products.importMappingDesc")
            : t("products.importPreviewDesc")
        }
        onClose={closeImportModal}
        size={importStep === "upload" ? "sm" : "xl"}
      >
        {importStep === "upload" ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2" aria-label={t("products.importProgress")}>
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-content">
                  1
                </span>
                {t("products.stepFile")}
              </span>
              <span className="h-0.5 flex-1 bg-[#e6e8ee]" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8a8f9e]">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-[#e6e8ee] text-[11px] font-bold">
                  2
                </span>
                {t("products.stepColumns")}
              </span>
              <span className="h-0.5 flex-1 bg-[#e6e8ee]" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8a8f9e]">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-[#e6e8ee] text-[11px] font-bold">
                  3
                </span>
                {t("products.stepPreview")}
              </span>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-[#d6dae4] bg-[#f7f8fa] px-5 py-8 text-center transition hover:border-primary/50 hover:bg-[#eff6ff]/50 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
              <Upload className="h-7 w-7 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#22252e]">
                {selectedFile ? selectedFile.name : t("products.selectExcelFile")}
              </span>
              <span className="text-xs text-[#5e6270]">
                {t("products.excelFileLimit")}
              </span>
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={(event) => {
                  setSelectedFile(event.target.files?.[0] ?? null);
                  setImportError(null);
                  setImportStep("upload");
                }}
              />
            </label>

            {importError && (
              <div className="flex items-start gap-2.5 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-3 text-xs text-[#991b1b]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
                <span>{importError}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-sm text-[#5e6270]">
              <Download className="h-4 w-4" aria-hidden="true" />
              <button
                type="button"
                onClick={handleDownloadSample}
                className="font-semibold text-primary underline decoration-primary/35 underline-offset-4 transition hover:text-primary/80 hover:decoration-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {t("products.downloadSample")}
              </button>
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeImportModal}
                disabled={isImportLoading}
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#e6e8ee] bg-white px-5 py-2 text-center text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] disabled:opacity-50"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={handleAnalyzeFile}
                disabled={!selectedFile || isImportLoading}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-center text-sm font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isImportLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                {t("products.verifyFile")}
              </button>
            </div>
          </div>
        ) : importStep === "mapping" ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2" aria-label={t("products.importProgress")}>
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803d]">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#15803d] text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                {t("products.stepFile")}
              </span>
              <span className="h-0.5 flex-1 bg-[#bbf7d0]" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-content">
                  2
                </span>
                {t("products.stepColumns")}
              </span>
              <span className="h-0.5 flex-1 bg-[#e6e8ee]" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8a8f9e]">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-[#e6e8ee] text-[11px] font-bold">
                  3
                </span>
                {t("products.stepPreview")}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#22252e]">
                    {selectedFile?.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5e6270]">
                    {t("products.columnsAndRowsDetected", { columns: availableColumns.length, rows: totalFileRows })}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#3f4451] ring-1 ring-[#e6e8ee]">
                {t("products.headerRow", { row: columnMapping.headerRowNumber ?? 1 })}
              </span>
            </div>

            <div className="rounded-[16px] border border-[#c7dbfd] bg-[#eff6ff] p-3.5 text-xs text-[#1e40af]">
              <p className="font-semibold text-[#1e3a8a]">{t("products.mappingNoticeTitle")}</p>
              <p className="mt-0.5 text-[#1d4ed8]">
                {t("products.mappingNoticeDesc")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.productNameField")} <span className="text-[#dc2626]">*</span>
                  </label>
                  <span className="rounded-full bg-[#fef2f2] px-2 py-0.5 text-[10px] font-semibold text-[#dc2626]">
                    {t("common.required")}
                  </span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.productNameFieldDesc")}</p>
                <select
                  value={columnMapping.nameColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, nameColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.selectColumnPlaceholder")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.unitPriceAmd")} <span className="text-[#dc2626]">*</span>
                  </label>
                  <span className="rounded-full bg-[#fef2f2] px-2 py-0.5 text-[10px] font-semibold text-[#dc2626]">
                    {t("common.required")}
                  </span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.unitPriceDesc")}</p>
                <select
                  value={columnMapping.priceColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, priceColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.selectColumnPlaceholder")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.skuCodeField")}
                  </label>
                  <span className="text-[10px] text-[#8a8f9e]">{t("common.optional")}</span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.skuCodeDesc")}</p>
                <select
                  value={columnMapping.codeColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, codeColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.dontSelectAutoCode")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.category")}
                  </label>
                  <span className="text-[10px] text-[#8a8f9e]">{t("common.optional")}</span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.categoryFieldDesc")}</p>
                <select
                  value={columnMapping.categoryColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, categoryColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.defaultNoCategory")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.packagingField")}
                  </label>
                  <span className="text-[10px] text-[#8a8f9e]">{t("common.optional")}</span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.packagingFieldDesc")}</p>
                <select
                  value={columnMapping.packagingColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, packagingColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.dontSelect")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#3f4451]">
                    {t("products.unitField")}
                  </label>
                  <span className="text-[10px] text-[#8a8f9e]">{t("common.optional")}</span>
                </div>
                <p className="text-[11px] text-[#5e6270]">{t("products.unitFieldDesc")}</p>
                <select
                  value={columnMapping.unitColumn ?? ""}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setColumnMapping((prev) => ({ ...prev, unitColumn: val }));
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-xs font-medium text-[#22252e] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">{t("products.defaultUnitPiece")}</option>
                  {availableColumns.map((col) => (
                    <option key={col.index} value={col.index}>
                      [{col.letter}] {col.name} {col.sampleValue ? `(${col.sampleValue})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {importPreviewData.length > 0 && (
              <div className="rounded-[16px] border border-[#e6e8ee] bg-[#f7f8fa] p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5e6270]">
                    {t("products.quickSampleTitle")}
                  </span>
                  <span className="text-xs text-[#5e6270]">
                    {t("products.totalProductsCount", { count: importPreviewData.length })}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {importPreviewData.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#eef0f5] bg-white px-3 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[#8a8f9e]">#{item.rowNumber}</span>
                        <span className="font-semibold text-[#22252e]">{item.name || t("products.noName")}</span>
                        {item.code && <span className="rounded-full bg-[#f7f8fa] px-2 py-0.5 font-mono text-[10px] text-[#5e6270]">{item.code}</span>}
                        {item.categoryName && <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] text-primary">{item.categoryName}</span>}
                        {item.packaging && <span className="rounded-full bg-[#f7f8fa] px-2 py-0.5 text-[10px] text-[#5e6270]">{item.packaging}</span>}
                      </div>
                      <div className="font-bold text-[#15803d] tabular-nums">
                        {formatAmd(item.price)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {importError && (
              <div className="flex items-start gap-2.5 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-3 text-xs text-[#991b1b]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
                <span>{importError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setImportStep("upload")}
                disabled={isImportLoading}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("products.chooseAnotherFile")}
              </button>
              <button
                type="button"
                onClick={handleApplyMapping}
                disabled={isImportLoading || !columnMapping.nameColumn || !columnMapping.priceColumn}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-center text-sm font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isImportLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                {t("products.showPreview")}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2" aria-label={t("products.importProgress")}>
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803d]">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#15803d] text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                {t("products.stepFile")}
              </span>
              <span className="h-0.5 flex-1 bg-[#bbf7d0]" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803d]">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#15803d] text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                {t("products.stepColumns")}
              </span>
              <span className="h-0.5 flex-1 bg-primary/30" aria-hidden="true" />
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-content">
                  3
                </span>
                {t("products.stepPreview")}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#22252e]">
                    {selectedFile?.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5e6270]">
                    [{availableColumns.find((c) => c.index === columnMapping.nameColumn)?.letter}] {availableColumns.find((c) => c.index === columnMapping.nameColumn)?.name || "—"} •
                    [{availableColumns.find((c) => c.index === columnMapping.priceColumn)?.letter}] {availableColumns.find((c) => c.index === columnMapping.priceColumn)?.name || "—"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportStep("mapping")}
                className="rounded-full border border-[#e6e8ee] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#22252e] transition hover:bg-[#f7f8fa]"
              >
                {t("products.changeColumns")}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[16px] border border-[#bbf7d0] bg-[#ecfdf3] px-4 py-3">
                <p className="text-2xl font-bold tracking-tight text-[#14532d] tabular-nums">
                  {importPreviewData.filter((x) => x.isValid).length}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#15803d]">{t("products.readyToImport")}</p>
              </div>
              <div className="rounded-[16px] border border-[#fde68a] bg-[#fffbeb] px-4 py-3">
                <p className="text-2xl font-bold tracking-tight text-[#78350f] tabular-nums">
                  {importPreviewData.filter((x) => !x.isValid).length}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#b45309]">{t("products.needsAttention")}</p>
              </div>
              <div className="rounded-[16px] border border-[#e6e8ee] bg-[#f7f8fa] px-4 py-3">
                <p className="text-2xl font-bold tracking-tight text-[#22252e] tabular-nums">
                  {importPreviewData.length}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#5e6270]">{t("products.totalDetected")}</p>
              </div>
            </div>

            <div className="max-h-80 overflow-x-auto overflow-y-auto rounded-[18px] border border-[#e6e8ee]">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="sticky top-0 border-b border-[#eef0f5] bg-[#f7f8fa] text-[11px] font-bold uppercase tracking-[0.12em] text-[#5e6270]">
                  <tr>
                    <th className="px-4 py-3">{t("products.tableRow")}</th>
                    <th className="px-4 py-3">{t("common.product")}</th>
                    <th className="px-4 py-3">{t("products.tableCategory")}</th>
                    <th className="px-4 py-3">{t("common.price")}</th>
                    <th className="px-4 py-3">{t("products.tableCode")}</th>
                    <th className="px-4 py-3">{t("common.status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f5]">
                  {importPreviewData.map((product) => {
                    const hasIssues = !product.isValid;
                    return (
                      <tr key={product.rowNumber} className={hasIssues ? "bg-[#fffbeb]/60" : "bg-white"}>
                        <td className="px-4 py-3 font-mono text-xs text-[#5e6270]">{product.rowNumber}</td>
                        <td className="px-4 py-3 font-semibold text-[#22252e]">{product.name || "—"}</td>
                        <td className="px-4 py-3 text-[#5e6270]">{product.categoryName || t("products.noCategory")}</td>
                        <td className="px-4 py-3 text-[#3f4451] tabular-nums">{formatAmd(product.price)}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#5e6270]">{product.code || "—"}</td>
                        <td className="px-4 py-3">
                          {hasIssues ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b45309]">
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              {product.validationErrors?.join(", ") || t("common.error")}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {t("products.ready")}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {importError && (
              <div className="flex items-start gap-2.5 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-3 text-xs text-[#991b1b]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" />
                <span>{importError}</span>
              </div>
            )}

            {importPreviewData.some((x) => !x.isValid) && (
              <p className="rounded-[14px] bg-[#fffbeb] px-4 py-3 text-sm leading-5 text-[#78350f]">
                {t("products.errorRowsNotice", { count: importPreviewData.filter((x) => x.isValid).length })}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setImportStep("mapping")}
                disabled={isImportLoading}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("products.backToColumns")}
              </button>
              <button
                type="button"
                onClick={handleStartImport}
                disabled={isImportLoading || importPreviewData.filter((x) => x.isValid).length === 0}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-center text-sm font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isImportLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                {t("products.importCountProducts", { count: importPreviewData.filter((x) => x.isValid).length })}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={productToDelete !== null}
        title={t("products.deleteProductModalTitle")}
        description={t("products.deleteProductModalDesc")}
        onClose={closeDeleteModal}
        size="sm"
      >
        {productToDelete ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3 rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa] p-3.5">
              {productToDelete.image ? (
                <img
                  src={productToDelete.image}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-[#e6e8ee]"
                />
              ) : (
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-white text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#22252e]">
                  {productToDelete.name}
                </p>
                <p className="mt-0.5 text-xs text-[#5e6270]">
                  {productToDelete.id} · {formatProductCategory(productToDelete)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-[16px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[#7f1d1d]">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#dc2626]"
                aria-hidden="true"
              />
              <p className="text-sm leading-6 text-[#991b1b]">
                {t("products.deleteProductModalWarning")}
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDeleteModal}
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#e6e8ee] bg-white px-5 py-2 text-center text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa]"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={handleDeleteProduct}
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#dc2626] px-5 py-2 text-center text-sm font-semibold text-white transition hover:bg-[#b91c1c]"
              >
                {t("products.deleteConfirm")}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </DashboardTableContent>
  );
}
