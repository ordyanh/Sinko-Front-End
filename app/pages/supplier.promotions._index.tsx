import { BadgePercent, Gift, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { useEffect, useState } from "react";
import {
  DashboardTableContent,
  TableLayout,
  type TableColumn,
  type SearchFilterDefinition,
  type SearchFilterValue,
} from "~/shared/ui";
import Modal from "~/shared/ui/modal";
import {
  getLoggedInUser,
  getSupplierPromotions,
  type StoredSupplierPromotion,
} from "~/shared/lib/indexed-db";
import { useTranslation } from "~/shared/lib/i18n";

type PromotionType = "FixedPrice" | "Percentage" | "BuyXGetY";
type PromotionStatus = "Draft" | "Scheduled" | "Active" | "Expired" | "Disabled";

type PromotionProduct = {
  productId: number;
  fixedPrice: number | null;
  discountPercent: number | null;
};

type Promotion = {
  id: string;
  name: string | null;
  description: string | null;
  type: PromotionType;
  startDate: string;
  endDate: string;
  status: PromotionStatus;
  products: PromotionProduct[] | null;
};

function promotionFromStored(promotion: StoredSupplierPromotion): Promotion {
  return {
    id: promotion.id,
    name: promotion.name,
    description: promotion.description,
    type: promotion.type,
    startDate: promotion.startDate,
    endDate: promotion.endDate ?? "—",
    status: promotion.status === "Active" ? "Active" : "Draft",
    products: promotion.productIds.map((productId, index) => ({
      productId: Number(productId.replace(/\D/g, "")) || index + 1,
      fixedPrice: promotion.type === "FixedPrice"
        ? Number(Object.values(promotion.fixedPrices)[0]) || null
        : null,
      discountPercent: promotion.type === "Percentage"
        ? Number(promotion.discountPercent) || null
        : null,
    })),
  };
}

const statusClasses: Record<PromotionStatus, string> = {
  Draft: "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270]",
  Scheduled: "border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]",
  Active: "border-[#bbf7d0] bg-[#ecfdf3] text-[#15803d]",
  Expired: "border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
  Disabled: "border-[#fecaca] bg-[#fef2f2] text-[#dc2626]",
};

const statusDotColors: Record<string, string> = {
  Active: "bg-[#15803d]",
  Draft: "bg-[#6b7280]",
  Scheduled: "bg-[#0284c7]",
  Expired: "bg-[#d97706]",
  Disabled: "bg-[#dc2626]",
};

function formatDate(date: string, t: (k: string) => string) {
  if (!date || date === "—") return t("promotions.noEndDate");
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return t("promotions.noEndDate");

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function SupplierPromotionsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function getPromotionTypeLabel(type: PromotionType): string {
    switch (type) {
      case "FixedPrice":
        return t("promotions.fixedPrice");
      case "Percentage":
        return t("promotions.percentageDiscount");
      case "BuyXGetY":
        return t("promotions.buyXGetY");
      default:
        return type;
    }
  }

  function getPromotionStatusLabel(status: PromotionStatus): string {
    switch (status) {
      case "Draft":
        return t("promotions.statusDraft");
      case "Active":
        return t("promotions.statusLive");
      case "Scheduled":
        return t("promotions.statusScheduled");
      case "Expired":
        return t("promotions.statusExpired");
      case "Disabled":
        return t("promotions.statusDisabled");
      default:
        return status;
    }
  }

  const promotionSearchFilters: SearchFilterDefinition[] = [
    {
      id: "status",
      label: t("common.status"),
      options: (Object.keys(statusClasses) as PromotionStatus[]).map((status) => ({
        value: status,
        label: getPromotionStatusLabel(status),
      })),
    },
    {
      id: "type",
      label: t("promotions.promotionType"),
      options: [
        { value: "FixedPrice", label: t("promotions.fixedPrice") },
        { value: "Percentage", label: t("promotions.percentageDiscount") },
        { value: "BuyXGetY", label: t("promotions.buyXGetY") },
      ],
    },
  ];

  const columns: TableColumn<Promotion>[] = [
    {
      id: "name",
      header: t("common.name"),
      cell: (promotion) => (
        <div className="min-w-48">
          <p className="font-semibold text-[#22252e]">
            {promotion.name ?? t("promotions.untitledPromotion")}
          </p>
          <p className="mt-0.5 text-xs text-[#5e6270]">{promotion.id}</p>
        </div>
      ),
    },
    {
      id: "type",
      header: t("promotions.promotionType"),
      cell: (promotion) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            promotion.type === "BuyXGetY"
              ? "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]"
              : promotion.type === "Percentage"
                ? "border-[#fbd0dd] bg-[#fff3f6] text-[#b83259]"
                : "border-[#c7dbfd] bg-[#eff6ff] text-[#1d4ed8]"
          }`}
        >
          {getPromotionTypeLabel(promotion.type)}
        </span>
      ),
    },
    {
      id: "description",
      header: t("products.description"),
      className: "min-w-72 max-w-96",
      cell: (promotion) => (
        <p className="line-clamp-2 text-[#5e6270]">{promotion.description ?? "—"}</p>
      ),
    },
    {
      id: "products",
      header: t("nav.products"),
      cell: (promotion) => {
        const count = promotion.products?.length ?? 0;
        return `${count} ${count === 1 ? t("common.product") : t("nav.products")}`;
      },
    },
    {
      id: "start-date",
      header: t("promotions.startDate"),
      cell: (promotion) => formatDate(promotion.startDate, t),
    },
    {
      id: "end-date",
      header: t("promotions.validUntil"),
      cell: (promotion) => formatDate(promotion.endDate, t),
    },
    {
      id: "status",
      header: t("common.status"),
      cell: (promotion) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusClasses[promotion.status]}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${statusDotColors[promotion.status] ?? "bg-[#6b7280]"}`}
            aria-hidden="true"
          />
          {getPromotionStatusLabel(promotion.status)}
        </span>
      ),
    },
  ];
  const [searchValue, setSearchValue] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>(
    [],
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [selectedPromotionType, setSelectedPromotionType] =
    useState<"discount" | "buy-x-get-y" | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      if (!user || user.role !== "supplier") return;
      const savedPromotions = await getSupplierPromotions(user.id);
      if (!isCurrent) return;

      const saved = savedPromotions.map(promotionFromStored);
      const uniquePromos: Promotion[] = [];
      const seenIds = new Set<string>();
      const seenNames = new Set<string>();

      for (const p of saved) {
        const normName = p.name?.trim().toLowerCase() || "";
        if (seenIds.has(p.id)) continue;
        if (normName && seenNames.has(normName)) continue;

        seenIds.add(p.id);
        if (normName) seenNames.add(normName);
        uniquePromos.push(p);
      }

      setPromotions(uniquePromos);
    })();

    return () => {
      isCurrent = false;
    };
  }, []);

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const filteredPromotions = promotions.filter((promotion) => {
    const matchesSearch = [
      promotion.id,
      promotion.name ?? "",
      promotion.description ?? "",
      getPromotionTypeLabel(promotion.type),
      getPromotionStatusLabel(promotion.status),
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearchValue);
    const matchesFilters = selectedFilters.every((filter) => {
      const promotionValue =
        filter.filterId === "status" ? promotion.status : promotion.type;
      const doesMatch = promotionValue === filter.value;

      return filter.operator === "is" ? doesMatch : !doesMatch;
    });

    return matchesSearch && matchesFilters;
  });
  const visiblePromotions = filteredPromotions.slice(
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

  function startPromotion() {
    if (!selectedPromotionType) return;

    setIsTypeModalOpen(false);
    navigate(`/supplier/promotions/new?type=${selectedPromotionType}`);
  }

  const activeStatus =
    selectedFilters.find((f) => f.filterId === "status" && f.operator === "is")?.value ?? "All";

  const statusFilterBar = (
    <div className="flex flex-wrap items-center gap-2">
      {(["All", "Active", "Draft"] as const).map((statusTab) => {
        const isActive = activeStatus === statusTab;
        const count =
          statusTab === "All"
            ? promotions.length
            : promotions.filter((p) => p.status === statusTab).length;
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
                    id: `quick-promo-status-${statusTab}`,
                    filterId: "status",
                    operator: "is",
                    value: statusTab,
                  },
                ];
              });
              setPage(1);
            }}
            className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition ${
              isActive
                ? "border-primary bg-primary text-primary-content shadow-[0_6px_16px_rgba(37,99,235,0.22)]"
                : "border-[#e6e8ee] bg-white text-[#3f4451] hover:border-[#cfd5e2] hover:bg-[#f7f8fa]"
            }`}
          >
            {statusTab !== "All" ? (
              <span
                className={`h-2 w-2 rounded-full ${isActive ? "bg-white" : statusDotColors[statusTab]}`}
                aria-hidden="true"
              />
            ) : null}
            <span>{statusTab === "All" ? t("common.all") : getPromotionStatusLabel(statusTab)}</span>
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
        title={t("promotions.title")}
        icon={<BadgePercent className="h-5 w-5" aria-hidden="true" />}
        primaryAction={
          <button
            type="button"
            onClick={() => {
              setSelectedPromotionType(null);
              setIsTypeModalOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:brightness-95"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("promotions.createPromotion")}
          </button>
        }
        filterBar={statusFilterBar}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={t("common.search")}
        searchFilters={promotionSearchFilters}
        selectedSearchFilters={selectedFilters}
        onSelectedSearchFiltersChange={handleSelectedFiltersChange}
        columns={columns}
        rows={visiblePromotions}
        getRowKey={(promotion) => promotion.id}
        rowLink={(promotion) => `/supplier/promotions/${promotion.id}`}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10, 25, 50, 100]}
        totalCount={filteredPromotions.length}
        emptyMessage={t("common.noResults")}
      />

      <Modal
        isOpen={isTypeModalOpen}
        title={t("promotions.chooseOfferType")}
        description={t("promotions.createPromotionDesc")}
        onClose={() => setIsTypeModalOpen(false)}
        size="sm"
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedPromotionType("discount")}
            className={`w-full rounded-[20px] border p-5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 ${
              selectedPromotionType === "discount"
                ? "border-primary bg-[#eff6ff] ring-1 ring-primary"
                : "border-[#e6e8ee] bg-white hover:border-primary/40 hover:bg-[#f7f8fa]"
            }`}
            aria-pressed={selectedPromotionType === "discount"}
          >
            <span className="flex items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                <BadgePercent className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-bold text-[#22252e]">
                  {t("promotions.productDiscount")}
                </span>
                <span className="mt-1 block text-sm leading-6 text-[#5e6270]">
                  {t("promotions.productDiscountDesc")}
                </span>
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPromotionType("buy-x-get-y")}
            className={`w-full rounded-[20px] border p-5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 ${
              selectedPromotionType === "buy-x-get-y"
                ? "border-primary bg-[#eff6ff] ring-1 ring-primary"
                : "border-[#e6e8ee] bg-white hover:border-primary/40 hover:bg-[#f7f8fa]"
            }`}
            aria-pressed={selectedPromotionType === "buy-x-get-y"}
          >
            <span className="flex items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#f5f3ff] text-[#6d28d9]">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-bold text-[#22252e]">
                  {t("promotions.buyXGetY")}
                </span>
                <span className="mt-1 block text-sm leading-6 text-[#5e6270]">
                  {t("promotions.buyXGetYDesc")}
                </span>
              </span>
            </span>
          </button>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsTypeModalOpen(false)}
              className="h-10 rounded-full border border-[#e6e8ee] bg-white px-5 text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa]"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={startPromotion}
              disabled={!selectedPromotionType}
              className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("common.next")}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardTableContent>
  );
}
