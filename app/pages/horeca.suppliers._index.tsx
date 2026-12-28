import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Filter,
  MapPin,
  Package,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import type { MarketplaceProduct } from "~/entities/product";
import { getMarketplaceSuppliers } from "~/shared/api";
import { DashboardPageContent, Pagination } from "~/shared/ui";
import {
  getLocalizedCategoryName,
  getLocalizedRegion,
  useTranslation,
} from "~/shared/lib/i18n";

type DirectorySupplier = {
  id: string;
  name: string;
  initials: string;
  categories: string[];
  serviceArea: string;
  description: string;
};

const supplierCardThemes = [
  {
    gradient:
      "from-[#ebf2ee] via-[#f7fbf9] to-white dark:from-[#122620] dark:via-[#142026] dark:to-[#131b2a]",
    accentText: "text-[#15803d]",
    iconBg: "bg-[#15803d] text-white",
    pillBg: "bg-[#ebf2ee] text-[#15803d] dark:bg-emerald-500/20",
    countBg: "bg-[#dce9e1] text-[#15803d] dark:bg-emerald-500/20",
  },
  {
    gradient:
      "from-[#f4f0ec] via-[#fbf9f7] to-white dark:from-[#261d14] dark:via-[#1c1b24] dark:to-[#131b2a]",
    accentText: "text-[#92400e]",
    iconBg: "bg-[#9a5b13] text-white",
    pillBg: "bg-[#f4f0ec] text-[#92400e] dark:bg-amber-500/20",
    countBg: "bg-[#ebe3da] text-[#92400e] dark:bg-amber-500/20",
  },
  {
    gradient:
      "from-[#f2ecfc] via-[#faf8fe] to-white dark:from-[#1f1833] dark:via-[#18192c] dark:to-[#131b2a]",
    accentText: "text-[#6d28d9]",
    iconBg: "bg-[#7c3aed] text-white",
    pillBg: "bg-[#f2ecfc] text-[#6d28d9] dark:bg-violet-500/20",
    countBg: "bg-[#e9ddfb] text-[#6d28d9] dark:bg-violet-500/20",
  },
  {
    gradient:
      "from-[#eaf4f7] via-[#f6fbfc] to-white dark:from-[#102630] dark:via-[#141f2b] dark:to-[#131b2a]",
    accentText: "text-[#0e7490]",
    iconBg: "bg-[#0e7490] text-white",
    pillBg: "bg-[#eaf4f7] text-[#0e7490] dark:bg-cyan-500/20",
    countBg: "bg-[#d6edf2] text-[#0e7490] dark:bg-cyan-500/20",
  },
];

function getSupplierInitials(companyName: string) {
  const initials = companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return initials || "S";
}

function SupplierCard({
  supplier,
  themeIndex,
  supplierProducts,
}: {
  supplier: DirectorySupplier;
  themeIndex: number;
  supplierProducts: MarketplaceProduct[];
}) {
  const { t } = useTranslation();
  const theme = supplierCardThemes[themeIndex % supplierCardThemes.length];
  const previewProducts = supplierProducts.slice(0, 4);
  const extraCount = Math.max(0, supplierProducts.length - 4);

  return (
    <Link
      to={`/horeca/suppliers/${supplier.id}`}
      className={`group flex h-full flex-col overflow-hidden rounded-[22px] border border-[#e6e8ee]/90 bg-gradient-to-b ${theme.gradient} p-5 shadow-[0_1px_2px_rgba(15,23,41,0.04),0_8px_24px_rgba(15,23,41,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,41,0.09)] dark:border-slate-700/80 dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-xs font-extrabold tracking-tight shadow-xs ${theme.iconBg}`}
          role="img"
          aria-label={t("common.logoOf", { name: supplier.name })}
        >
          {supplier.initials}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={`truncate text-[15px] font-bold tracking-tight ${theme.accentText}`}>
            {supplier.name}
          </h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803d]">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("suppliers.verified")}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1 truncate text-xs text-[#5e6270]">
              <MapPin className="h-3 w-3 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
              <span className="truncate">{getLocalizedRegion(supplier.serviceArea, t)}</span>
            </span>
          </div>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-[12.5px] leading-5 text-[#5e6270]">
        {supplier.description}
      </p>

      <div className="mt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
          {t("auth.categories")}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {supplier.categories.slice(0, 5).map((category) => (
            <span
              key={category}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${theme.pillBg}`}
            >
              {getLocalizedCategoryName(category, t)}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {Array.from({ length: 4 }, (_, idx) => {
          const product = previewProducts[idx];
          return (
            <div
              key={product?.id ?? `thumb-${idx}`}
              className="flex aspect-square items-center justify-center overflow-hidden rounded-[12px] border border-[#eef0f5] bg-white p-1 dark:border-slate-700/70"
            >
              {product?.image ? (
                <img
                  src={product.image}
                  alt={product.title}
                  className="h-full w-full rounded-[8px] object-contain"
                />
              ) : (
                <Package className="h-4 w-4 text-[#c6cbd6]" aria-hidden="true" />
              )}
            </div>
          );
        })}
        <div
          className={`flex aspect-square items-center justify-center rounded-[12px] text-xs font-extrabold tabular-nums ${theme.countBg}`}
        >
          +{extraCount > 0 ? extraCount : Math.max(supplierProducts.length, 4)}
        </div>
      </div>

      <div className="mt-auto pt-4">
        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#22252e] shadow-[0_2px_6px_rgba(15,23,42,0.04)] transition group-hover:border-primary/40 group-hover:text-primary">
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t("suppliers.viewCatalog")}</span>
        </span>
      </div>
    </Link>
  );
}

export default function HorecaSuppliersPage() {
  const { t } = useTranslation();
  const outletContext = useOutletContext<{ catalogProducts?: MarketplaceProduct[] } | undefined>();
  const catalogProducts = outletContext?.catalogProducts ?? [];
  const [suppliers, setSuppliers] = useState<DirectorySupplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  useEffect(() => {
    if (!isCategoryMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsCategoryMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCategoryMenuOpen]);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      try {
        const backendSuppliers = await getMarketplaceSuppliers();
        if (isCurrent) {
          const mapped = backendSuppliers.map((s) => ({
            id: s.id,
            name: s.companyName,
            initials: getSupplierInitials(s.companyName),
            categories:
              Array.isArray(s.productCategories) && s.productCategories.length > 0
                ? s.productCategories
                : ["Produce", "General"],
            serviceArea: s.serviceArea || s.address || "Yerevan",
            description: s.description || `${s.companyName} — Synko.`,
          }));
          setSuppliers(mapped);
          setLoadError(null);
        }
      } catch {
        if (isCurrent) {
          setLoadError(t("common.noResults"));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [t]);

  const categoryEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of suppliers) {
      const seenForSupplier = new Set<string>();
      for (const cat of s.categories) {
        if (cat && !seenForSupplier.has(cat)) {
          seenForSupplier.add(cat);
          counts.set(cat, (counts.get(cat) ?? 0) + 1);
        }
      }
    }
    const sorted = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return [{ name: "All", count: suppliers.length }, ...sorted];
  }, [suppliers]);

  const filteredCategoryEntries = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categoryEntries;
    return categoryEntries.filter((entry) => {
      const label =
        entry.name === "All"
          ? t("products.allCategories")
          : getLocalizedCategoryName(entry.name, t);
      return (
        entry.name.toLowerCase().includes(q) || label.toLowerCase().includes(q)
      );
    });
  }, [categoryEntries, categorySearch, t]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suppliers.filter((supplier) => {
      const matchesCategory =
        selectedCategory === "All" ||
        supplier.categories.some((c) => c.toLowerCase() === selectedCategory.toLowerCase());

      if (!matchesCategory) return false;
      if (!q) return true;

      const searchableText = [
        supplier.name,
        supplier.serviceArea,
        supplier.description,
        ...supplier.categories,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(q);
    });
  }, [suppliers, searchQuery, selectedCategory]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedCategory]);

  const pagedSuppliers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredSuppliers.slice(start, start + pageSize);
  }, [filteredSuppliers, page, pageSize]);

  return (
    <DashboardPageContent className="space-y-6 pb-12">
      {/* Rose Blush Suppliers Banner */}
      <section className="relative overflow-hidden rounded-[24px] border border-[#f9dce5] bg-gradient-to-br from-[#fff1f5] via-[#fdf5f8] to-[#fbf9fa] px-6 py-7 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:px-8 sm:py-8 dark:from-[#261423] dark:via-[#1a1829] dark:to-[#131b2a] dark:shadow-[0_12px_32px_rgba(0,0,0,0.32)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#fcd4de]/45 blur-3xl dark:bg-[#e85d86]/20"
        />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="max-w-xl flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
              {t("nav.suppliers")}
            </p>
            <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#22252e] sm:text-[32px]">
              {t("suppliers.title")}
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-[#5e6270]">
              {t("suppliers.subtitle")}
            </p>

            <div className="relative mt-5 max-w-md">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8f9e]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("suppliers.searchPlaceholder")}
                className="h-11 w-full rounded-full border border-[#e6e8ee] bg-white pl-11 pr-10 text-sm text-[#22252e] shadow-[0_4px_14px_rgba(15,23,42,0.04)] placeholder:text-[#8a8f9e] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                aria-label={t("nav.suppliers")}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a8f9e] hover:text-[#22252e]"
                  aria-label={t("common.clearSearch")}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <p className="shrink-0 text-sm font-medium text-[#5e6270]">
            {isLoading ? (
              t("common.loading")
            ) : (
              <>
                <span className="text-lg font-extrabold text-[#22252e] tabular-nums">
                  {filteredSuppliers.length}
                </span>{" "}
                {t("nav.suppliers")}
              </>
            )}
          </p>
        </div>
      </section>

      {/* Searchable Category Dropdown (Figma HoReCa · Suppliers · Category dropdown) */}
      {!isLoading && categoryEntries.length > 1 ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#5e6270]">
            {t("products.category")}
          </span>
          <div ref={categoryDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsCategoryMenuOpen((open) => !open)}
              aria-expanded={isCategoryMenuOpen}
              aria-haspopup="listbox"
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border bg-white px-4 py-2 text-xs font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition ${
                isCategoryMenuOpen || selectedCategory !== "All"
                  ? "border-primary ring-2 ring-primary/15"
                  : "border-[#e6e8ee] hover:border-[#fbd0dd]"
              }`}
            >
              <Filter className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                {selectedCategory === "All"
                  ? t("products.allCategories")
                  : getLocalizedCategoryName(selectedCategory, t)}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#5e6270] transition-transform duration-200 ${
                  isCategoryMenuOpen ? "rotate-180 text-primary" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {isCategoryMenuOpen ? (
              <div
                role="listbox"
                aria-label={t("products.category")}
                className="absolute left-0 top-[calc(100%+8px)] z-30 w-[290px] max-w-[calc(100vw-2rem)] rounded-[20px] border border-[#e6e8ee] bg-white p-2.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)] dark:border-slate-700 dark:bg-[#131b2a]"
              >
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a8f9e]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={categorySearch}
                    onChange={(event) => setCategorySearch(event.target.value)}
                    placeholder={t("suppliers.searchCategories")}
                    autoFocus
                    className="h-9 w-full rounded-full border border-primary/50 bg-white pl-9 pr-3 text-xs text-[#22252e] placeholder:text-[#8a8f9e] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                  />
                </div>

                <ul className="mt-2 max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
                  {filteredCategoryEntries.length > 0 ? (
                    filteredCategoryEntries.map((entry) => {
                      const isSelected = selectedCategory === entry.name;
                      const label =
                        entry.name === "All"
                          ? t("products.allCategories")
                          : getLocalizedCategoryName(entry.name, t);
                      return (
                        <li key={entry.name}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setSelectedCategory(entry.name);
                              setIsCategoryMenuOpen(false);
                              setCategorySearch("");
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-xs transition ${
                              isSelected
                                ? "bg-[#fff3f6] font-semibold text-[#b83259]"
                                : "font-medium text-[#3f4451] hover:bg-[#f7f8fa]"
                            }`}
                          >
                            <span className="min-w-0 truncate">{label}</span>
                            <span className="inline-flex shrink-0 items-center gap-2">
                              <span
                                className={`tabular-nums ${
                                  isSelected ? "font-bold text-[#b83259]" : "text-[#8a8f9e]"
                                }`}
                              >
                                {entry.count}
                              </span>
                              {isSelected ? (
                                <CheckCircle2
                                  className="h-3.5 w-3.5 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })
                  ) : (
                    <li className="px-3 py-4 text-center text-xs text-[#8a8f9e]">
                      {t("suppliers.noCategoriesFound")}
                    </li>
                  )}
                </ul>
              </div>
            ) : null}
          </div>

          {selectedCategory !== "All" ? (
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className="inline-flex items-center gap-1 rounded-full border border-[#fbd0dd] bg-[#fff3f6] px-3 py-1.5 text-xs font-semibold text-[#b83259] transition hover:bg-[#fde4eb]"
            >
              <span>{getLocalizedCategoryName(selectedCategory, t)}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Suppliers Grid */}
      {loadError ? (
        <p className="rounded-[20px] border border-[#fecaca] bg-[#fef2f2] px-5 py-4 text-sm text-[#dc2626]">
          {loadError}
        </p>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={t("common.loading")}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-[22px] bg-white" />
          ))}
        </div>
      ) : filteredSuppliers.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pagedSuppliers.map((supplier, idx) => {
              const supplierProds = catalogProducts.filter(
                (p) =>
                  p.supplierId === supplier.id ||
                  p.supplier.toLowerCase() === supplier.name.toLowerCase(),
              );
              return (
                <SupplierCard
                  key={supplier.id}
                  supplier={supplier}
                  themeIndex={idx}
                  supplierProducts={supplierProds}
                />
              );
            })}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={filteredSuppliers.length}
            onPageChange={setPage}
            itemName={t("nav.suppliers")}
          />
        </>
      ) : suppliers.length > 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 py-12 text-center">
          <Search className="mx-auto h-8 w-8 text-[#8a8f9e]" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-[#22252e]">{t("common.noResults")}</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
            }}
            className="mt-4 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-xs font-semibold text-[#22252e] transition hover:bg-[#f7f8fa]"
          >
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t("common.reset")}</span>
          </button>
        </div>
      ) : (
        <p className="rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-10 text-center text-sm text-[#5e6270]">
          {t("common.noResults")}
        </p>
      )}
    </DashboardPageContent>
  );
}
