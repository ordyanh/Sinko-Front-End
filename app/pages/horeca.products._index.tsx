import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { Check, Gift, LayoutGrid, List, Minus, Package, Plus, Search, ShoppingCart, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router";
import {
  formatMarketplacePrice,
  getHorecaMarketplaceProducts,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import {
  getLocalizedPromotionBenefit,
  getLocalizedPromotionConditions,
  getLocalizedPromotionType,
  getPromotionProductIds,
  getPromotionalPrice,
  getPromotionsForProduct,
  type MarketplacePromotion,
} from "~/entities/promotion";
import {
  DashboardPageContent,
  Pagination,
  type SearchFilterValue,
} from "~/shared/ui";
import {
  getLocalizedCategoryName,
  useTranslation,
  type Language,
  type TranslateFn,
} from "~/shared/lib/i18n";

function getDiscountDetails(
  originalPrice: number,
  discountedPrice: number,
  t: TranslateFn,
  language: Language,
) {
  const saving = originalPrice - discountedPrice;
  if (saving <= 0) return undefined;

  return {
    percentageLabel: t("promotions.benefitPercentOff", {
      percent: Math.round((saving / originalPrice) * 100),
    }),
    savingsLabel: t("products.saveAmount", {
      amount: formatMarketplacePrice(saving, language),
    }),
  };
}

function ProductCard({
  product,
  cartLines,
  onSetOptionQuantity,
  onOpenOptions,
}: {
  product: MarketplaceProduct;
  cartLines: MarketplaceCartLine[];
  onSetOptionQuantity: (option: MarketplaceSellingOption, nextQty: number) => void;
  onOpenOptions: () => void;
}) {
  const { t, language } = useTranslation();
  const availableOptions = getMarketplaceSellingOptions(product);
  const [activeOptionId, setActiveOptionId] = useState(
    () => availableOptions[0]?.id ?? "",
  );
  const activeOption =
    availableOptions.find((o) => o.id === activeOptionId) ?? availableOptions[0];
  const { price: productPrice, promotion: pricePromotion } = getPromotionalPrice(
    product,
    activeOption,
  );
  const discount = pricePromotion
    ? getDiscountDetails(activeOption.price, productPrice, t, language)
    : undefined;
  const bxgyPromotion =
    getPromotionsForProduct(product.id).find(
      (promotion) =>
        promotion.type === "BuyXGetY" &&
        promotion.productIds[0] === product.id &&
        promotion.giftChoices?.length,
    ) ??
    getPromotionsForProduct(product.id).find(
      (promotion) =>
        promotion.type === "BuyXGetY" && promotion.productIds[0] === product.id,
    );
  const activeOptionCartQty =
    cartLines.find(
      (line) =>
        line.product.id === product.id && line.option.id === activeOption.id,
    )?.quantity ?? 0;

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-[22px] border bg-white shadow-[0_1px_2px_rgba(15,23,41,0.04),0_8px_24px_rgba(15,23,41,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,41,0.09)] ${
        activeOptionCartQty > 0
          ? "border-[#fbd0dd] ring-1 ring-primary/30"
          : "border-[#e6e8ee] hover:border-[#fbd0dd]"
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#f7f8fa] p-3">
        <Link
          to={`/horeca/products/${product.id}`}
          className="flex h-full w-full items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary"
          aria-label={t("common.viewItem", { name: product.title })}
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.title}
              onError={(e) => {
                e.currentTarget.style.opacity = "0";
              }}
              className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <Package className="h-10 w-10 text-[#c6cbd6]" aria-hidden="true" />
          )}
        </Link>
        {pricePromotion ? (
          <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-primary-content shadow-xs">
            {discount?.percentageLabel ?? getLocalizedPromotionBenefit(pricePromotion, t, language)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-[11.5px] font-medium text-[#5e6270]">{product.supplier}</p>
        <h2 className="mt-1 line-clamp-2 min-h-[2.4rem] text-[14.5px] font-bold leading-snug tracking-tight text-[#22252e]">
          <Link
            to={`/horeca/products/${product.id}`}
            className="transition hover:text-primary"
          >
            {product.title}
          </Link>
        </h2>

        {availableOptions.length > 1 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {availableOptions.map((option) => {
              const isSelected = option.id === activeOption.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setActiveOptionId(option.id)}
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                    isSelected
                      ? "border-[#fbd0dd] bg-[#fff3f6] text-[#b83259]"
                      : "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270] hover:border-[#cfd5e2]"
                  }`}
                >
                  {getMarketplaceOptionLabel(option, t)}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-0.5 text-xs text-[#5e6270]">
            {getMarketplaceOptionLabel(activeOption, t)}
          </p>
        )}

        {bxgyPromotion ? (
          <Link
            to={`/horeca/products/${product.id}?promotion=${bxgyPromotion.id}`}
            className="mt-2.5 flex items-center gap-2 rounded-[12px] border border-[#ddd6fe] bg-[#f5f3ff] px-2.5 py-1.5 text-left transition hover:bg-[#ede9fe]"
          >
            <Gift className="h-3.5 w-3.5 shrink-0 text-[#6d28d9]" aria-hidden="true" />
            <span className="truncate text-[11px] font-bold text-[#5b21b6]">
              {getLocalizedPromotionBenefit(bxgyPromotion, t, language)}
            </span>
          </Link>
        ) : null}

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              {pricePromotion ? (
                <p className="text-[11px] text-[#8a8f9e] line-through tabular-nums">
                  {formatMarketplacePrice(activeOption.price, language)}
                </p>
              ) : null}
              <p className="whitespace-nowrap text-[16px] font-extrabold tracking-tight text-[#22252e] tabular-nums">
                {formatMarketplacePrice(productPrice, language)}
              </p>
            </div>
            <p className="truncate text-right text-[11px] font-medium text-[#5e6270]">
              {getMarketplaceMinimumOrderLabel(activeOption, t)}
            </p>
          </div>

          {activeOptionCartQty > 0 ? (
            <div className="mt-3 flex min-h-11 w-full items-center justify-between gap-1 rounded-full bg-primary px-1.5 py-1.5 text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.24)]">
              <button
                type="button"
                onClick={() =>
                  onSetOptionQuantity(
                    activeOption,
                    activeOptionCartQty <= activeOption.minimumOrderQuantity
                      ? 0
                      : activeOptionCartQty - 1,
                  )
                }
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
                aria-label={`${t("common.decreaseQuantity")}: ${product.title}`}
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="inline-flex min-w-0 items-center justify-center gap-1.5 text-center text-xs font-bold leading-tight tabular-nums">
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {activeOptionCartQty} {t("cart.inCart", "in cart")}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onSetOptionQuantity(activeOption, activeOptionCartQty + 1)}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
                aria-label={`${t("common.increaseQuantity")}: ${product.title}`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                bxgyPromotion?.giftChoices?.length
                  ? onOpenOptions()
                  : onSetOptionQuantity(
                      activeOption,
                      activeOption.minimumOrderQuantity,
                    )
              }
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.24)] transition hover:brightness-95 active:scale-[0.99]"
            >
              <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("products.addToCart")}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function HorecaProductsPage() {
  const { t, language } = useTranslation();
  const [searchParams] = useSearchParams();
  const [searchValue, setSearchValue] = useState("");
  const [selectedCategoryPill, setSelectedCategoryPill] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<SearchFilterValue[]>([]);
  const {
    cartLines,
    setCartLineQuantity,
    promotions,
    catalogProducts,
    promotionGiftProductIds,
    setPromotionGiftProductId,
  } = useOutletContext<{
    cartLines: MarketplaceCartLine[];
    promotions: MarketplacePromotion[];
    catalogProducts?: MarketplaceProduct[];
    promotionGiftProductIds: Record<string, string>;
    setCartLineQuantity: (
      product: MarketplaceProduct,
      option: MarketplaceSellingOption,
      quantity: number,
    ) => void;
    setPromotionGiftProductId: (promotionId: string, productId: string) => void;
  }>();
  const [selectedProduct, setSelectedProduct] = useState<MarketplaceProduct | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [selectionQuantity, setSelectionQuantity] = useState(1);
  const supplierFromUrl = searchParams.get("supplier");
  const promotionFromUrl = searchParams.get("promotion");

  useEffect(() => {
    if (catalogProducts && catalogProducts.length > 0) {
      setProducts(catalogProducts);
      setIsLoadingProducts(false);
      return;
    }

    let isCurrent = true;
    void (async () => {
      const catalog = await getHorecaMarketplaceProducts();
      if (isCurrent) setProducts(catalog);
    })()
      .catch(() => {
        if (isCurrent) setProductsError("__LOAD_CATALOG_ERROR__");
      })
      .finally(() => {
        if (isCurrent) setIsLoadingProducts(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [catalogProducts]);

  useEffect(() => {
    setSelectedFilters(
      supplierFromUrl
        ? [
            {
              id: "supplier-from-directory",
              filterId: "supplier",
              operator: "is",
              value: supplierFromUrl,
            },
          ]
        : [],
    );
  }, [supplierFromUrl]);

  const selectedPromotion = promotions.find((promotion) => promotion.id === promotionFromUrl);

  const allCategoryPills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      for (const cat of product.category.split(", ").map((c) => c.trim()).filter(Boolean)) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
    return [
      { label: "All", count: products.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({ label, count })),
    ];
  }, [products]);

  const normalizedSearchValue = searchValue.trim().toLowerCase();
  const visibleProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchesSearch = [product.title, product.supplier, product.category]
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearchValue);
        const matchesCategoryPill =
          selectedCategoryPill === "All" ||
          product.category
            .split(", ")
            .map((c) => c.trim())
            .includes(selectedCategoryPill);
        const matchesFilters = selectedFilters.every((filter) => {
          const doesMatch =
            filter.filterId === "supplier"
              ? product.supplier === filter.value
              : product.category.split(", ").includes(filter.value);

          return filter.operator === "is" ? doesMatch : !doesMatch;
        });

        return (
          matchesSearch &&
          matchesCategoryPill &&
          matchesFilters &&
          (!selectedPromotion || getPromotionProductIds(selectedPromotion).includes(product.id))
        );
      }),
    [normalizedSearchValue, products, selectedCategoryPill, selectedFilters, selectedPromotion],
  );

  useEffect(() => {
    setPage(1);
  }, [normalizedSearchValue, selectedCategoryPill, selectedFilters]);

  const pagedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return visibleProducts.slice(start, start + pageSize);
  }, [visibleProducts, page, pageSize]);

  const selectedOptions = selectedProduct ? getMarketplaceSellingOptions(selectedProduct) : [];
  const selectedOption = selectedOptions.find((option) => option.id === selectedOptionId) ?? selectedOptions[0];
  const selectedPricePromotion =
    selectedProduct && selectedOption ? getPromotionalPrice(selectedProduct, selectedOption).promotion : undefined;
  const selectedBxgyPromotion = selectedProduct
    ? getPromotionsForProduct(selectedProduct.id).find(
        (promotion) => promotion.type === "BuyXGetY" && promotion.productIds[0] === selectedProduct.id,
      )
    : undefined;
  const activeQuickGiftPromotion =
    selectedBxgyPromotion?.triggerOptionId === selectedOption?.id ? selectedBxgyPromotion : undefined;
  const quickGiftChoices = activeQuickGiftPromotion?.giftChoices ?? [];
  const selectedQuickGiftProductId = activeQuickGiftPromotion
    ? promotionGiftProductIds[activeQuickGiftPromotion.id] ?? quickGiftChoices[0]?.productId
    : undefined;

  function openProductSelector(product: MarketplaceProduct) {
    const firstOption = getMarketplaceSellingOptions(product)[0];
    setSelectedProduct(product);
    setSelectedOptionId(firstOption.id);
    setSelectionQuantity(firstOption.minimumOrderQuantity);
  }

  function handleQuickAdd(product: MarketplaceProduct) {
    const firstOption = getMarketplaceSellingOptions(product)[0];
    if (!firstOption) return;
    const existingQty =
      cartLines.find(
        (line) => line.product.id === product.id && line.option.id === firstOption.id,
      )?.quantity ?? 0;
    const nextQty = existingQty === 0 ? firstOption.minimumOrderQuantity : existingQty + 1;
    setCartLineQuantity(product, firstOption, nextQty);
  }

  function selectSellingOption(option: MarketplaceSellingOption) {
    setSelectedOptionId(option.id);
    setSelectionQuantity(option.minimumOrderQuantity);
  }

  function addSelectedOptionToCart() {
    if (!selectedProduct || !selectedOption) return;
    const qualifyingGiftPromotion = getPromotionsForProduct(selectedProduct.id).find(
      (promotion) =>
        promotion.type === "BuyXGetY" &&
        promotion.productIds[0] === selectedProduct.id &&
        promotion.triggerOptionId === selectedOption.id &&
        promotion.giftChoices?.length,
    );
    if (qualifyingGiftPromotion?.giftChoices?.[0]) {
      setPromotionGiftProductId(
        qualifyingGiftPromotion.id,
        promotionGiftProductIds[qualifyingGiftPromotion.id] ?? qualifyingGiftPromotion.giftChoices[0].productId,
      );
    }
    const currentQuantity =
      cartLines.find(
        (line) => line.product.id === selectedProduct.id && line.option.id === selectedOption.id,
      )?.quantity ?? 0;
    setCartLineQuantity(selectedProduct, selectedOption, currentQuantity + selectionQuantity);
    setSelectedProduct(null);
  }

  return (
    <DashboardPageContent className="space-y-6 pb-12">
      {/* Rose Blush Supplier Market Banner */}
      <section className="relative overflow-hidden rounded-[24px] border border-[#f9dce5] bg-gradient-to-br from-[#fff1f5] via-[#fdf5f8] to-[#fbf9fa] px-6 py-7 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:px-8 sm:py-8 dark:from-[#261423] dark:via-[#1a1829] dark:to-[#131b2a] dark:shadow-[0_12px_32px_rgba(0,0,0,0.32)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#fcd4de]/45 blur-3xl dark:bg-[#e85d86]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#f7b2c7]/30 blur-3xl dark:bg-[#e85d86]/15"
        />

        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
              {t("products.supplierMarketplace")}
            </p>
            <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#22252e] sm:text-[32px]">
              {t("products.stockKitchenSimply")}
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-[#5e6270]">
              {selectedPromotion
                ? `${selectedPromotion.title}: ${getLocalizedPromotionBenefit(selectedPromotion, t, language)}. ${getLocalizedPromotionConditions(selectedPromotion, t)}`
                : t("products.browseIngredients")}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="relative w-full max-w-md">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8f9e]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder={t("products.searchProductsSuppliersCategories")}
                  className="h-11 w-full rounded-full border border-[#e6e8ee] bg-white pl-11 pr-10 text-sm text-[#22252e] shadow-[0_4px_14px_rgba(15,23,42,0.04)] placeholder:text-[#8a8f9e] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                />
                {searchValue ? (
                  <button
                    type="button"
                    onClick={() => setSearchValue("")}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a8f9e] hover:text-[#22252e]"
                    aria-label={t("common.clearSearch")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              {selectedFilters.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedFilters.map((filter) => {
                    const displayValue =
                      filter.filterId === "supplier"
                        ? filter.value
                        : getLocalizedCategoryName(filter.value, t);
                    return (
                      <span
                        key={filter.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#fbd0dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#b83259]"
                      >
                        <span>{displayValue}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedFilters((current) => current.filter((f) => f.id !== filter.id))
                          }
                          aria-label={t("common.removeFilter", { name: displayValue })}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Pills */}
      {allCategoryPills.length > 2 ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {allCategoryPills.map((cat) => {
            const active = selectedCategoryPill === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => setSelectedCategoryPill(cat.label)}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-primary bg-primary text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.22)]"
                    : "border-[#e6e8ee] bg-white text-[#3f4451] hover:border-[#fbd0dd] hover:bg-[#fff3f6]"
                }`}
              >
                <span>{cat.label === "All" ? t("common.all", "All") : getLocalizedCategoryName(cat.label, t)}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-[#f2f4f8] text-[#5e6270]"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Count & Today's Selection Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-medium text-[#5e6270]">
          <span className="font-bold text-[#22252e] tabular-nums">{visibleProducts.length}</span>{" "}
          {t("nav.products")}
        </p>
        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259] sm:block">
            {t("products.todaysSelection")}
          </span>
          <div className="inline-flex rounded-full border border-[#e6e8ee] bg-white p-0.5 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label={t("products.gridView")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition ${
                viewMode === "grid"
                  ? "bg-primary text-primary-content"
                  : "text-[#5e6270] hover:text-[#22252e]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label={t("products.listView")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition ${
                viewMode === "list"
                  ? "bg-primary text-primary-content"
                  : "text-[#5e6270] hover:text-[#22252e]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid / List */}
      {isLoadingProducts ? (
        <div className="flex min-h-56 items-center justify-center rounded-[24px] border border-[#e6e8ee] bg-white px-6 text-center text-sm font-medium text-[#5e6270]">
          {t("products.loadingCatalog")}
        </div>
      ) : productsError ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-[24px] border border-dashed border-[#fbd0dd] bg-[#fff3f6] px-6 text-center">
          <h2 className="font-bold text-[#22252e]">{t("products.catalogUnavailable")}</h2>
          <p className="mt-1 text-sm text-[#b83259]">
            {productsError === "__LOAD_CATALOG_ERROR__"
              ? t("products.loadCatalogError")
              : productsError}
          </p>
        </div>
      ) : visibleProducts.length > 0 ? (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {pagedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartLines={cartLines}
                  onSetOptionQuantity={(option, nextQty) => {
                    setCartLineQuantity(product, option, nextQty);
                  }}
                  onOpenOptions={() => openProductSelector(product)}
                />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[#eef0f5] overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
              {pagedProducts.map((product) => {
                const availableOptions = getMarketplaceSellingOptions(product);
                const startingOption = availableOptions[0];
                const { price: productPrice, promotion: pricePromotion } = getPromotionalPrice(
                  product,
                  startingOption,
                );
                const cartQuantity = cartLines
                  .filter((line) => line.product.id === product.id)
                  .reduce((total, line) => total + line.quantity, 0);
                return (
                  <div
                    key={product.id}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#fafbfe] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Link
                        to={`/horeca/products/${product.id}`}
                        className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#f7f8fa] ring-1 ring-[#e6e8ee]"
                      >
                        {product.image ? (
                          <img src={product.image} alt={product.title} className="h-full w-full object-contain p-1" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[#c6cbd6]">
                            <Package className="h-6 w-6" />
                          </span>
                        )}
                      </Link>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/horeca/products/${product.id}`}
                            className="truncate font-bold text-[#22252e] hover:text-primary"
                          >
                            {product.title}
                          </Link>
                          <span className="rounded-full bg-[#f7f8fa] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e6270]">
                            {getLocalizedCategoryName(product.category, t)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5e6270]">
                          {product.supplier} · {availableOptions.map((opt) => getMarketplaceOptionLabel(opt, t)).join(" · ")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-right">
                        <p className="text-base font-extrabold text-[#22252e] tabular-nums">
                          {formatMarketplacePrice(productPrice, language)}
                        </p>
                        {pricePromotion ? (
                          <p className="text-xs text-[#8a8f9e] line-through tabular-nums">
                            {formatMarketplacePrice(startingOption.price, language)}
                          </p>
                        ) : (
                          <p className="text-xs text-[#5e6270]">
                            / {getMarketplaceOptionLabel(startingOption, t)}
                          </p>
                        )}
                      </div>

                      {cartQuantity > 0 && availableOptions.length === 1 ? (
                        <div className="inline-flex h-9 items-center rounded-full border border-[#fbd0dd] bg-[#fff3f6] px-1">
                          <button
                            type="button"
                            onClick={() =>
                              setCartLineQuantity(
                                product,
                                startingOption,
                                cartQuantity <= startingOption.minimumOrderQuantity
                                  ? 0
                                  : cartQuantity - 1,
                              )
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-primary"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-9 px-2 text-center text-xs font-bold text-[#22252e] tabular-nums">
                            {cartQuantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCartLineQuantity(product, startingOption, cartQuantity + 1)
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-content"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            availableOptions.length > 1
                              ? openProductSelector(product)
                              : handleQuickAdd(product)
                          }
                          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-center text-xs font-semibold text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.22)] transition hover:brightness-95"
                        >
                          <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {cartQuantity > 0
                              ? `${cartQuantity} ${t("cart.inCart", "in cart")}`
                              : t("products.addToCart")}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={visibleProducts.length}
            onPageChange={setPage}
            itemName={t("nav.products")}
          />
        </>
      ) : (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 text-center">
          <Search className="h-7 w-7 text-[#8a8f9e]" aria-hidden="true" />
          <h2 className="mt-3 font-bold text-[#22252e]">{t("products.noProductsFound")}</h2>
          <p className="mt-1 text-sm text-[#5e6270]">{t("products.subtitle")}</p>
        </div>
      )}

      <Dialog open={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)} className="relative z-50">
        <DialogBackdrop className="fixed inset-0 bg-[#212633]/40 backdrop-blur-[2px]" />
        <div className="fixed inset-0 overflow-y-auto p-4 sm:p-8">
          <div className="flex min-h-full items-center justify-center">
            <DialogPanel className="w-full max-w-lg overflow-hidden rounded-[28px] border border-[#e6e8ee] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
              {selectedProduct && selectedOption ? (
                <>
                  <div className="flex items-start justify-between border-b border-[#eef0f5] p-6">
                    <div className="flex min-w-0 gap-4">
                      {selectedProduct.image ? (
                        <img
                          src={selectedProduct.image}
                          alt=""
                          className="h-16 w-16 rounded-[14px] object-cover ring-1 ring-[#e6e8ee]"
                        />
                      ) : (
                        <span className="grid h-16 w-16 place-items-center rounded-[14px] bg-[#f7f8fa] text-[#8a8f9e]">
                          <Package className="h-6 w-6" />
                        </span>
                      )}
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                          {t("products.packaging")}
                        </p>
                        <DialogTitle className="mt-1 text-xl font-bold tracking-tight text-[#22252e]">
                          {selectedProduct.title}
                        </DialogTitle>
                        <p className="mt-0.5 text-xs text-[#5e6270]">{selectedProduct.supplier}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6e8ee] text-[#5e6270] transition hover:bg-[#f7f8fa]"
                      aria-label={t("products.closeProductOptions")}
                    >
                      <X className="h-4.5 w-4.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="space-y-3 p-6">
                    {selectedOptions.map((option) => {
                      const active = option.id === selectedOption.id;
                      const { price: optionPrice, promotion: pricePromotion } = getPromotionalPrice(
                        selectedProduct,
                        option,
                      );
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => selectSellingOption(option)}
                          className={`flex w-full items-center justify-between gap-4 rounded-[18px] border p-4 text-left transition ${
                            active
                              ? "border-primary bg-[#fff3f6] ring-1 ring-primary/25"
                              : "border-[#e6e8ee] hover:border-[#fbd0dd]"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              className={`grid h-9 w-9 place-items-center rounded-[12px] ${
                                active ? "bg-primary text-primary-content" : "bg-[#f7f8fa] text-[#5e6270]"
                              }`}
                            >
                              <Package className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span>
                              <span className="block font-semibold text-[#22252e]">
                                {getMarketplaceOptionLabel(option, t)}
                              </span>
                              <span className="mt-0.5 block text-xs text-[#5e6270]">
                                {getMarketplaceMinimumOrderLabel(option, t)}
                              </span>
                            </span>
                          </span>
                          <span className="text-right">
                            <span className="block font-bold text-[#22252e] tabular-nums">
                              {formatMarketplacePrice(optionPrice, language)}
                            </span>
                            {pricePromotion ? (
                              <span className="mt-0.5 block text-xs text-[#8a8f9e] line-through tabular-nums">
                                {formatMarketplacePrice(option.price, language)}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                    {getPromotionsForProduct(selectedProduct.id).length > 0 ||
                    (activeQuickGiftPromotion && quickGiftChoices.length > 0) ? (
                      <div className="space-y-2 pt-1">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                          {t("promotions.activePromotions")}
                        </p>
                        <div className="rounded-[18px] border border-[#fde68a] bg-[#fffbeb] p-4">
                          {selectedPricePromotion ? (
                            <p className="flex items-start gap-2 text-[13px] text-[#92400e]">
                              <Sparkles
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]"
                                aria-hidden="true"
                              />
                              <span>
                                <span className="font-bold">
                                  {getLocalizedPromotionType(selectedPricePromotion.type, t)} ·{" "}
                                  {getLocalizedPromotionBenefit(selectedPricePromotion, t, language)}
                                </span>{" "}
                                {t("products.appliesToProduct")}
                              </span>
                            </p>
                          ) : null}

                          {selectedBxgyPromotion ? (
                            <div className={selectedPricePromotion ? "mt-2.5 border-t border-[#fde68a]/80 pt-2.5" : ""}>
                              <p className="flex items-center gap-2 text-[13.5px] font-bold text-[#92400e]">
                                <Sparkles
                                  className="h-4 w-4 shrink-0 text-[#b45309]"
                                  aria-hidden="true"
                                />
                                <span>
                                  {t("products.buyXGetY")} ·{" "}
                                  {getLocalizedPromotionBenefit(selectedBxgyPromotion, t, language)}
                                </span>
                              </p>
                              <p className="mt-1 text-xs leading-5 text-[#92400e]/85">
                                {t("products.bxgyCartNote")}
                              </p>

                              {activeQuickGiftPromotion && quickGiftChoices.length > 0 ? (
                                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("promotions.chooseYourGift")}>
                                  {quickGiftChoices.map((choice) => {
                                    const giftProduct = products.find(
                                      (product) => product.id === choice.productId,
                                    );
                                    if (!giftProduct) return null;
                                    const active = choice.productId === selectedQuickGiftProductId;
                                    return (
                                      <button
                                        key={choice.productId}
                                        type="button"
                                        onClick={() =>
                                          setPromotionGiftProductId(
                                            activeQuickGiftPromotion.id,
                                            choice.productId,
                                          )
                                        }
                                        aria-pressed={active}
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                          active
                                            ? "border-primary/40 bg-[#fff3f6] text-[#b83259] shadow-2xs"
                                            : "border-[#e6e8ee] bg-white text-[#3f4451] hover:border-[#fbd0dd]"
                                        }`}
                                      >
                                        {active ? (
                                          <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                                        ) : null}
                                        <span>{giftProduct.title}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between rounded-[18px] bg-[#f7f8fa] px-4 py-3">
                      <span>
                        <span className="block text-sm font-semibold text-[#22252e]">{t("products.quantity")}</span>
                        <span className="mt-0.5 block text-xs text-[#5e6270]">
                          {getMarketplaceMinimumOrderLabel(selectedOption, t)}
                        </span>
                      </span>
                      <div className="inline-flex h-10 items-center rounded-full border border-[#fbd0dd] bg-white px-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectionQuantity((current) =>
                              Math.max(selectedOption.minimumOrderQuantity, current - 1),
                            )
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary hover:bg-[#fff3f6]"
                          aria-label={t("common.decreaseQuantity")}
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold text-[#22252e] tabular-nums">
                          {selectionQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectionQuantity((current) => current + 1)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary hover:bg-[#fff3f6]"
                          aria-label={t("common.increaseQuantity")}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-[#eef0f5] bg-white px-6 py-4">
                    <div>
                      <span className="block text-xs font-medium text-[#5e6270]">
                        {t("common.total")}
                      </span>
                      <span className="text-lg font-extrabold tracking-tight text-[#22252e] tabular-nums">
                        {formatMarketplacePrice(
                          getPromotionalPrice(selectedProduct, selectedOption).price *
                            selectionQuantity,
                          language,
                        )}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={addSelectedOptionToCart}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-center text-sm font-semibold text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.28)] transition hover:brightness-95"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t("products.addToCart")}</span>
                    </button>
                  </div>
                </>
              ) : null}
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </DashboardPageContent>
  );
}
