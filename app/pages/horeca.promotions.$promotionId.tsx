import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Gift,
  Info,
  Package,
  ShoppingCart,
  Store,
  Tag,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import {
  getLocalizedPromotionBenefit,
  getLocalizedPromotionConditions,
  getLocalizedPromotionType,
  getPromotionGiftChoices,
  getPromotionProductIds,
  getPromotionalPrice,
  isPromotionActive,
  type MarketplacePromotion,
} from "~/entities/promotion";
import {
  formatMarketplacePrice,
  getHorecaMarketplaceProducts,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  marketplaceProducts,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import { DashboardPageContent } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

function formatShortDate(date?: string | null, lang = "en") {
  if (!date) return "";
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return "";
  const locale = lang === "hy" ? "hy-AM" : lang === "ru" ? "ru-RU" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function formatValidityRange(
  startDate: string | undefined,
  endDate: string | null | undefined,
  lang: string,
  noEndDateLabel: string,
) {
  const start = formatShortDate(startDate, lang);
  const end = formatShortDate(endDate, lang);
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} · ${noEndDateLabel}`;
  if (end) return end;
  return noEndDateLabel;
}

function EligibleProductCard({
  product,
  optionId,
  isBuyXGetY,
  inCartQty,
  onQuickAdd,
}: {
  product: MarketplaceProduct;
  optionId?: string;
  isBuyXGetY: boolean;
  inCartQty: number;
  onQuickAdd?: (option: MarketplaceSellingOption) => void;
}) {
  const { t, language } = useTranslation();
  const options = getMarketplaceSellingOptions(product);
  const option =
    (optionId ? options.find((item) => item.id === optionId) : undefined) ??
    options[0];
  const { price } = getPromotionalPrice(product, option);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-[#e6e8ee] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#fbd0dd] hover:shadow-[0_12px_28px_rgba(15,23,41,0.08)]">
      <Link
        to={`/horeca/products/${product.id}`}
        className="flex h-[186px] w-full items-center justify-center overflow-hidden bg-[#f7f8fa] p-4"
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="h-full max-h-[140px] w-full object-contain transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <Package className="h-12 w-12 text-[#c6cbd6]" aria-hidden="true" />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-xs leading-4 text-[#5e6270]">
          {product.supplier}
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-[#22252e]">
          <Link
            to={`/horeca/products/${product.id}`}
            className="transition hover:text-primary"
          >
            {product.title}
          </Link>
        </h3>
        {option ? (
          <p className="mt-1 truncate text-xs leading-4 text-[#5e6270]">
            {getMarketplaceOptionLabel(option, t)}
          </p>
        ) : null}

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline justify-between gap-2 pb-2.5">
            <span className="text-[18px] font-bold leading-[26px] text-[#22252e] tabular-nums">
              {isBuyXGetY
                ? t("promotions.eligible")
                : formatMarketplacePrice(price, language)}
            </span>
            {option ? (
              <span className="truncate text-xs leading-4 text-[#5e6270]">
                {getMarketplaceMinimumOrderLabel(option, t)}
              </span>
            ) : null}
          </div>

          {onQuickAdd && option ? (
            <button
              type="button"
              onClick={() => onQuickAdd(option)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content transition hover:brightness-95 active:scale-[0.99]"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {inCartQty > 0
                  ? `${inCartQty} ${t("cart.inCart", "in cart")}`
                  : t("products.addToCart")}
              </span>
            </button>
          ) : (
            <Link
              to={`/horeca/products/${product.id}`}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content transition hover:brightness-95"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("products.addToCart")}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default function HorecaPromotionDetailPage() {
  const { promotionId } = useParams();
  const { t, language } = useTranslation();
  const {
    promotions,
    catalogProducts: outletCatalogProducts,
    cartLines = [],
    setCartLineQuantity,
  } = useOutletContext<{
    promotions: MarketplacePromotion[];
    catalogProducts?: MarketplaceProduct[];
    cartLines?: MarketplaceCartLine[];
    setCartLineQuantity?: (
      product: MarketplaceProduct,
      option: MarketplaceSellingOption,
      quantity: number,
    ) => void;
  }>();
  const [catalogProducts, setCatalogProducts] = useState<MarketplaceProduct[]>(
    outletCatalogProducts ?? [],
  );

  useEffect(() => {
    if (outletCatalogProducts && outletCatalogProducts.length > 0) {
      setCatalogProducts(outletCatalogProducts);
      return;
    }
    void getHorecaMarketplaceProducts().then(setCatalogProducts);
  }, [outletCatalogProducts]);

  const promotion = promotions.find((item) => item.id === promotionId);
  if (!promotion || !isPromotionActive(promotion)) {
    return (
      <DashboardPageContent className="pb-12">
        <div className="rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 py-16 text-center">
          <h1 className="text-xl font-bold text-[#22252e]">
            {t("promotions.offerUnavailable")}
          </h1>
          <p className="mt-2 text-sm text-[#5e6270]">
            {t("promotions.offerUnavailableDesc")}
          </p>
          <Link
            to="/horeca/promotions"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content transition hover:brightness-95"
          >
            {t("promotions.backToPromotions")}
          </Link>
        </div>
      </DashboardPageContent>
    );
  }

  const promotionProducts = catalogProducts.length
    ? catalogProducts
    : marketplaceProducts;
  const triggerProduct = promotionProducts.find(
    (product) => product.id === promotion.productIds[0],
  );
  const giftChoices = getPromotionGiftChoices(promotion);
  const isBuyXGetY = promotion.type === "BuyXGetY";
  const detailLink =
    isBuyXGetY && triggerProduct
      ? `/horeca/products/${triggerProduct.id}?promotion=${promotion.id}`
      : `/horeca/products?promotion=${promotion.id}`;
  const eligibleProductsLink = `/horeca/products?promotion=${promotion.id}`;

  const promotionTypeLabel = getLocalizedPromotionType(promotion.type, t);
  const benefitLabel = getLocalizedPromotionBenefit(promotion, t, language);
  const conditionsText = getLocalizedPromotionConditions(promotion, t);

  const validityRange = formatValidityRange(
    promotion.startDate,
    promotion.endDate,
    language,
    t("promotions.noEndDate"),
  );

  // Build eligible product list matching Figma 541:4983:
  // For BuyXGetY -> gift choices (GET Y), falling back to promotion products.
  // For Percentage / FixedPrice -> all eligible products in the promotion.
  const eligibleProductEntries: Array<{
    product: MarketplaceProduct;
    optionId?: string;
    key: string;
  }> = [];

  if (isBuyXGetY && giftChoices.length > 0) {
    for (const choice of giftChoices) {
      const found = promotionProducts.find((p) => p.id === choice.productId);
      if (found) {
        eligibleProductEntries.push({
          product: found,
          optionId: choice.optionId,
          key: `${choice.productId}-${choice.optionId ?? "default"}`,
        });
      }
    }
  } else {
    const ids = Array.from(new Set(getPromotionProductIds(promotion)));
    for (const id of ids) {
      const found = promotionProducts.find((p) => p.id === id);
      if (found) {
        eligibleProductEntries.push({
          product: found,
          optionId:
            id === promotion.productIds[0]
              ? promotion.triggerOptionId
              : undefined,
          key: id,
        });
      }
    }
  }

  return (
    <DashboardPageContent className="space-y-6 pb-12">
      <Link
        to="/horeca/promotions"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5e6270] transition hover:text-[#22252e]"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t("promotions.backToPromotions")}</span>
      </Link>

      {/* Two-Column Layout matching Figma 541:4983 (Left 1fr + Right 400px) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          {/* Card / Promotion hero (Figma 541:5057) */}
          <section className="rounded-[24px] border border-[#fbd0dd] bg-[#fff7f9] p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[26px] items-center justify-center rounded-full bg-[#fff3f6] px-2.5 py-1 text-xs font-semibold leading-4 text-[#b83259]">
                {promotionTypeLabel}
              </span>
              {isBuyXGetY ? (
                <span className="inline-flex min-h-[26px] items-center justify-center rounded-full bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold leading-4 text-[#15803d]">
                  {t("promotions.freeGift")}
                </span>
              ) : benefitLabel ? (
                <span className="inline-flex min-h-[26px] items-center justify-center rounded-full bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold leading-4 text-[#15803d]">
                  {benefitLabel}
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 text-[24px] font-semibold leading-[32px] tracking-[-0.015em] text-[#22252e] sm:text-[28px] sm:leading-[36px]">
              {promotion.title}
            </h1>

            <p className="mt-2.5 text-sm leading-5 text-[#5e6270]">
              {promotion.supplierName}
              {promotion.description
                ? ` · ${promotion.description}`
                : ` · ${t("promotions.allPromotions")}`}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {isBuyXGetY ? (
                <>
                  <Link
                    to={detailLink}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content transition hover:brightness-95"
                  >
                    <span>{t("promotions.chooseYourGift")}</span>
                  </Link>
                  <Link
                    to={eligibleProductsLink}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-[#22252e] transition hover:bg-[#f7f8fa]"
                  >
                    <Package
                      className="h-4 w-4 shrink-0 text-[#5e6270]"
                      aria-hidden="true"
                    />
                    <span>{t("promotions.viewEligibleProducts")}</span>
                  </Link>
                </>
              ) : (
                <Link
                  to={eligibleProductsLink}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content transition hover:brightness-95"
                >
                  <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t("promotions.viewEligibleProducts")}</span>
                </Link>
              )}
            </div>
          </section>

          {/* Card / Conditions (Figma 541:5079) */}
          <section className="rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:px-7 sm:pb-7">
            <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#5e6270]">
              {t("promotions.conditions")}
            </h2>

            {isBuyXGetY ? (
              <div className="mt-4 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3.5 rounded-[18px] bg-[#f7f8fa] p-[18px]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white text-[#b83259]">
                    <Package className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase leading-4 text-[#b83259]">
                      {t("promotions.buyX")}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold leading-5 text-[#22252e]">
                      {triggerProduct?.title ??
                        t("promotions.selectTriggerProduct")}
                    </p>
                    <p className="mt-0.5 text-xs leading-4 text-[#5e6270]">
                      {t("promotions.requiredPaidQuantity")}:{" "}
                      {promotion.buyQuantity ?? 1}
                    </p>
                  </div>
                </div>

                <ArrowRight
                  className="hidden h-5 w-5 shrink-0 text-[#8a8f9e] sm:block"
                  aria-hidden="true"
                />

                <div className="flex min-w-0 flex-1 items-center gap-3.5 rounded-[18px] bg-[#f7f8fa] p-[18px]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white text-[#b83259]">
                    <Gift className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase leading-4 text-[#b83259]">
                      {t("promotions.getYFree")}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-5 text-[#22252e]">
                      {t("promotions.chooseGiftFromItems", {
                        quantity: promotion.giftQuantity ?? 1,
                        count: giftChoices.length,
                      })}
                    </p>
                    <p className="mt-0.5 text-xs leading-4 text-[#5e6270]">
                      {t("promotions.pickGiftOnProductPage")}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-3.5 rounded-[18px] bg-[#f7f8fa] p-[18px]">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white text-[#b83259]">
                  <Tag className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase leading-4 text-[#b83259]">
                    {promotionTypeLabel}
                  </p>
                  {benefitLabel ? (
                    <p className="mt-0.5 text-sm font-semibold leading-5 text-[#22252e]">
                      {benefitLabel}
                    </p>
                  ) : null}
                  <p className="mt-1 text-sm leading-5 text-[#5e6270]">
                    {conditionsText}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Eligible products section (Figma 541:5106) */}
          {eligibleProductEntries.length > 0 ? (
            <section className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase leading-4 text-[#b83259]">
                  {isBuyXGetY
                    ? t("promotions.getY")
                    : t("promotions.eligibleProducts")}
                </p>
                <h2 className="mt-1 text-[18px] font-semibold leading-[26px] text-[#22252e]">
                  {t("promotions.eligibleProducts")}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {eligibleProductEntries.map(({ product, optionId, key }) => {
                  const inCartQty = cartLines
                    .filter((line) => line.product.id === product.id)
                    .reduce((sum, line) => sum + line.quantity, 0);

                  return (
                    <EligibleProductCard
                      key={key}
                      product={product}
                      optionId={optionId}
                      isBuyXGetY={isBuyXGetY}
                      inCartQty={inCartQty}
                      onQuickAdd={
                        setCartLineQuantity
                          ? (option) => {
                              const currentQty =
                                cartLines.find(
                                  (line) =>
                                    line.product.id === product.id &&
                                    line.option.id === option.id,
                                )?.quantity ?? 0;
                              setCartLineQuantity(
                                product,
                                option,
                                currentQty > 0
                                  ? currentQty + 1
                                  : option.minimumOrderQuantity,
                              );
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>

        {/* Right Column: Offer details + Info callout (Figma 541:5142) */}
        <aside className="space-y-6">
          <section className="space-y-3.5 rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-[22px] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#5e6270]">
              {t("promotions.offerDetails")}
            </h2>

            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#f7f8fa] text-[#5e6270]">
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs leading-4 text-[#5e6270]">
                  {t("common.supplier")}
                </p>
                <p className="truncate text-sm font-semibold leading-5 text-[#22252e]">
                  {promotion.supplierName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#f7f8fa] text-[#5e6270]">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs leading-4 text-[#5e6270]">
                  {t("promotions.promotionType")}
                </p>
                <p className="truncate text-sm font-semibold leading-5 text-[#22252e]">
                  {promotionTypeLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#f7f8fa] text-[#5e6270]">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs leading-4 text-[#5e6270]">
                  {t("promotions.validity")}
                </p>
                <p className="text-sm font-semibold leading-5 text-[#22252e]">
                  {validityRange}
                </p>
              </div>
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-[16px] bg-[#eff6ff] px-4 py-3.5">
            <Info
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#2563eb]"
              aria-hidden="true"
            />
            <p className="text-[13px] font-semibold leading-[18px] text-[#2563eb]">
              {t("promotions.recheckNotice")}
            </p>
          </div>
        </aside>
      </div>
    </DashboardPageContent>
  );
}
