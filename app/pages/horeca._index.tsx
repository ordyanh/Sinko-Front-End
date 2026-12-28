import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import {
  formatMarketplacePrice,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import {
  isPromotionVisibleOnHome,
  PromotionCard,
  type MarketplacePromotion,
} from "~/entities/promotion";
import { getMarketplaceSuppliers } from "~/shared/api";
import { getLoggedInUser, getOrdersForHoreca, type StoredOrder } from "~/shared/lib/indexed-db";
import { DashboardPageContent } from "~/shared/ui";
import {
  getLocalizedCategoryName,
  getLocalizedRegion,
  useTranslation,
} from "~/shared/lib/i18n";

type SupplierCardPalette = {
  gradient: string;
  accentText: string;
  iconBg: string;
  countTileBg: string;
  countTileText: string;
};

const supplierPalettes: SupplierCardPalette[] = [
  {
    gradient:
      "from-[#ebf2ee] via-[#f7fbf9] to-white dark:from-[#122620] dark:via-[#142026] dark:to-[#131b2a]",
    accentText: "text-[#15803d]",
    iconBg: "bg-[#15803d] text-white",
    countTileBg: "bg-[#dce9e1] dark:bg-emerald-500/20",
    countTileText: "text-[#15803d]",
  },
  {
    gradient:
      "from-[#f4f0ec] via-[#fbf9f7] to-white dark:from-[#261d14] dark:via-[#1c1b24] dark:to-[#131b2a]",
    accentText: "text-[#92400e]",
    iconBg: "bg-[#9a5b13] text-white",
    countTileBg: "bg-[#ebe3da] dark:bg-amber-500/20",
    countTileText: "text-[#92400e]",
  },
  {
    gradient:
      "from-[#f2ecfc] via-[#faf8fe] to-white dark:from-[#1f1833] dark:via-[#18192c] dark:to-[#131b2a]",
    accentText: "text-[#6d28d9]",
    iconBg: "bg-[#7c3aed] text-white",
    countTileBg: "bg-[#e9ddfb] dark:bg-violet-500/20",
    countTileText: "text-[#6d28d9]",
  },
];

type RecommendedSupplier = {
  id?: string;
  name: string;
  initials: string;
  description: string;
  deliveryNote: string;
  deliveryWindow: string;
  serviceArea: string;
  categories: string[];
  paletteIndex: number;
};

function FeaturedSupplierCard({
  supplier,
  supplierProducts,
}: {
  supplier: RecommendedSupplier;
  supplierProducts: MarketplaceProduct[];
}) {
  const { t } = useTranslation();
  const palette = supplierPalettes[supplier.paletteIndex % supplierPalettes.length];
  const previewProducts = supplierProducts.slice(0, 4);
  const extraCount = Math.max(0, supplierProducts.length - 4);
  const displayDescription =
    supplier.description === "Trusted supplier on Synko platform."
      ? t("suppliers.trustedSupplierDesc")
      : supplier.description;

  return (
    <Link
      to={supplier.id ? `/horeca/suppliers/${supplier.id}` : "/horeca/suppliers"}
      className={`group flex flex-col overflow-hidden rounded-[22px] border border-[#e6e8ee]/90 bg-gradient-to-b ${palette.gradient} p-5 shadow-[0_1px_2px_rgba(15,23,41,0.04),0_8px_24px_rgba(15,23,41,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,41,0.09)] dark:border-slate-700/80 dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-xs font-extrabold tracking-tight shadow-xs ${palette.iconBg}`}
        >
          {supplier.initials}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className={`truncate text-[15px] font-bold tracking-tight ${palette.accentText}`}>
            {supplier.name}
          </h3>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803d]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t("suppliers.verified")}
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-[12.5px] leading-5 text-[#5e6270]">
        {displayDescription}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {supplier.categories.slice(0, 3).map((category) => (
          <span
            key={category}
            className="rounded-full border border-[#e6e8ee] bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#3f4451]"
          >
            {getLocalizedCategoryName(category, t)}
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#5e6270]">
        <span className="inline-flex min-w-0 items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
          <span className="truncate">{getLocalizedRegion(supplier.serviceArea, t)}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1">
          <Clock3 className="h-3.5 w-3.5 text-[#8a8f9e]" aria-hidden="true" />
          {supplier.deliveryWindow}
        </span>
      </div>

      <div className="mt-3.5 flex items-center gap-2 rounded-[12px] bg-[#eff6ff] px-3 py-2 text-[11.5px] font-semibold text-[#2563eb] dark:border dark:border-blue-500/25">
        <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{t("dashboard.nextDeliveryTomorrow")}</span>
      </div>

      <div className="mt-auto pt-3.5">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 4 }, (_, idx) => {
            const product = previewProducts[idx];
            return (
              <div
                key={product?.id ?? `placeholder-${idx}`}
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
            className={`flex aspect-square items-center justify-center rounded-[12px] text-xs font-extrabold tabular-nums ${palette.countTileBg} ${palette.countTileText}`}
          >
            +{extraCount > 0 ? extraCount : Math.max(supplierProducts.length, 4)}
          </div>
        </div>
      </div>
    </Link>
  );
}

function PopularProductCard({
  product,
  inCartQty,
  onQuickAdd,
}: {
  product: MarketplaceProduct;
  inCartQty: number;
  onQuickAdd?: () => void;
}) {
  const { t, language } = useTranslation();
  const firstOption = getMarketplaceSellingOptions(product)[0];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,41,0.04),0_8px_24px_rgba(15,23,41,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-[#fbd0dd] hover:shadow-[0_12px_28px_rgba(15,23,41,0.09)]">
      <Link
        to={`/horeca/products/${product.id}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#f7f8fa] p-3"
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <Package className="h-10 w-10 text-[#c6cbd6]" aria-hidden="true" />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="truncate text-[11.5px] font-medium text-[#5e6270]">{product.supplier}</p>
        <h3 className="mt-1 line-clamp-2 text-[14.5px] font-bold leading-snug tracking-tight text-[#22252e]">
          <Link to={`/horeca/products/${product.id}`} className="transition hover:text-primary">
            {product.title}
          </Link>
        </h3>
        {firstOption ? (
          <p className="mt-0.5 text-xs text-[#5e6270]">{getMarketplaceOptionLabel(firstOption, t)}</p>
        ) : null}

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[16px] font-extrabold tracking-tight text-[#22252e] tabular-nums">
              {formatMarketplacePrice(product.price, language)}
            </span>
            {firstOption ? (
              <span className="text-[11px] font-medium text-[#5e6270]">
                {getMarketplaceMinimumOrderLabel(firstOption, t)}
              </span>
            ) : null}
          </div>

          {onQuickAdd ? (
            <button
              type="button"
              onClick={onQuickAdd}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.24)] transition hover:brightness-95 active:scale-[0.99]"
            >
              <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {inCartQty > 0
                  ? `${inCartQty} ${t("cart.inCart", "in cart")}`
                  : t("products.addToCart")}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function HorecaDashboardPage() {
  const { t } = useTranslation();
  const offersScrollerRef = useRef<HTMLDivElement>(null);
  const { promotions, catalogProducts, cartLines, setCartLineQuantity } = useOutletContext<{
    promotions: MarketplacePromotion[];
    catalogProducts?: MarketplaceProduct[];
    cartLines?: MarketplaceCartLine[];
    setCartLineQuantity?: (
      product: MarketplaceProduct,
      option: MarketplaceSellingOption,
      quantity: number,
    ) => void;
  }>();
  const [suppliers, setSuppliers] = useState<RecommendedSupplier[]>([]);
  const [orders, setOrders] = useState<StoredOrder[]>([]);

  useEffect(() => {
    let isActive = true;
    getMarketplaceSuppliers()
      .then((backendSuppliers) => {
        if (!isActive || !backendSuppliers.length) return;
        const mapped = backendSuppliers.map((s, idx) => ({
          id: s.id,
          name: s.companyName || "Supplier",
          initials: (s.companyName || "S")
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
          description: s.description || "Trusted supplier on Synko platform.",
          deliveryNote: "Next delivery slot available tomorrow",
          deliveryWindow: "08:00–14:00",
          serviceArea: s.address || "Yerevan",
          categories:
            Array.isArray(s.productCategories) && s.productCategories.length > 0
              ? s.productCategories.slice(0, 3)
              : ["Produce", "General"],
          paletteIndex: idx,
        }));
        setSuppliers(mapped.slice(0, 6));
      })
      .catch(() => {});

    void (async () => {
      const user = await getLoggedInUser();
      if (!user || !isActive) return;
      const list = await getOrdersForHoreca(user.id);
      if (isActive) setOrders(list);
    })();

    return () => {
      isActive = false;
    };
  }, []);

  const allCatalog = catalogProducts ?? [];
  const popularProducts = allCatalog.slice(0, 4);
  const homePromotions = promotions.filter(isPromotionVisibleOnHome);
  const awaitingConfirmCount = orders.filter(
    (o) => o.status === "Waiting for restaurant confirmation",
  ).length;

  function scrollOffers(direction: "prev" | "next") {
    const el = offersScrollerRef.current;
    if (!el) return;
    const offset = direction === "next" ? 432 : -432;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: offset,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <DashboardPageContent className="space-y-9 pb-12">
      {/* Outer White Hero Frame + Inner Rose Blush Banner */}
      <section className="rounded-[28px] border border-[#e6e8ee] bg-white p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.04)]">
        <div className="relative overflow-hidden rounded-[22px] border border-[#f9dce5] bg-gradient-to-br from-[#fff1f5] via-[#fdf5f8] to-[#fbf9fa] px-6 py-7 sm:px-9 sm:py-9 dark:from-[#261423] dark:via-[#1a1829] dark:to-[#131b2a]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[#fcd4de]/45 blur-3xl dark:bg-[#e85d86]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-[#f7b2c7]/30 blur-3xl dark:bg-[#e85d86]/15"
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {t("dashboard.sourcingBoard")}
              </p>
              <h1 className="mt-2.5 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#22252e] sm:text-[32px]">
                {t("dashboard.kitchenStarts")}
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#5e6270]">
                {t("dashboard.kitchenSubtitle")}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/horeca/products"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-center text-[13.5px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t("dashboard.browseProducts")}</span>
                </Link>
                <Link
                  to="/horeca/suppliers"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-5 py-3 text-center text-[13.5px] font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
                >
                  <Store className="h-4 w-4 shrink-0 text-[#5e6270]" aria-hidden="true" />
                  <span>{t("dashboard.viewAllSuppliers")}</span>
                </Link>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3.5 self-start rounded-[20px] border border-white/90 bg-white/85 px-5 py-4 shadow-[0_10px_28px_rgba(15,23,42,0.06)] backdrop-blur-md lg:self-center dark:border-slate-700/80 dark:bg-[#131b2a]/90 dark:shadow-[0_12px_30px_rgba(0,0,0,0.35)]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff3f6] text-primary">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13.5px] font-bold text-[#22252e]">
                  {t("dashboard.freshLookTitle")}
                </p>
                <p className="mt-0.5 text-xs text-[#5e6270]">
                  {t("dashboard.freshLookSubtitle")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Urgent Counter-Offers Banner */}
      {awaitingConfirmCount > 0 ? (
        <section className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#fbd0dd] bg-[#fff3f6] px-6 py-4 shadow-[0_6px_18px_rgba(232,93,134,0.08)] sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#22252e]">
              {awaitingConfirmCount} · {t("orders.actionRequiredCounterOffer")}
            </p>
            <p className="mt-0.5 text-xs text-[#5e6270]">
              {t("orders.actionRequiredCounterOfferDesc")}
            </p>
          </div>
          <Link
            to="/horeca/orders"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-center text-xs font-semibold text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.25)] transition hover:brightness-95"
          >
            <span>
              {t("orders.reviewOffers")} ({awaitingConfirmCount})
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {/* Section 1: Suppliers' Offers */}
      {homePromotions.length > 0 ? (
        <section
          role="region"
          aria-roledescription="carousel"
          aria-label={t("dashboard.offersFromSuppliers")}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {t("dashboard.supplierPromotions")}
              </p>
              <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#22252e]">
                {t("dashboard.offersFromSuppliers")}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#5e6270]">
                {t("promotions.activePromotionsDesc")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollOffers("prev")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa] hover:text-[#22252e]"
                aria-label={t("common.previous")}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollOffers("next")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa] hover:text-[#22252e]"
                aria-label={t("common.next")}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/horeca/promotions"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-xs font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
              >
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("dashboard.viewAllOffers")}</span>
              </Link>
            </div>
          </div>

          <div
            ref={offersScrollerRef}
            className="synko-carousel-track flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
          >
            {homePromotions.map((promotion, idx) => (
              <div
                key={promotion.id}
                role="group"
                aria-roledescription="slide"
                aria-label={t("promotions.slideOf", {
                  index: idx + 1,
                  total: homePromotions.length,
                })}
                className="w-[320px] shrink-0 snap-start sm:w-[388px] lg:w-[416px]"
              >
                <PromotionCard promotion={promotion} index={idx} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Section 2: Featured Suppliers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
              {t("dashboard.handpickedForKitchen")}
            </p>
            <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#22252e]">
              {t("dashboard.recommendedSuppliers")}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#5e6270]">
              {t("suppliers.subtitle")}
            </p>
          </div>
          <Link
            to="/horeca/suppliers"
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-xs font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
          >
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t("dashboard.viewAllSuppliers")}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((supplier) => {
            const supplierProds = allCatalog.filter(
              (p) =>
                (supplier.id && p.supplierId === supplier.id) ||
                p.supplier.toLowerCase() === supplier.name.toLowerCase(),
            );
            return (
              <FeaturedSupplierCard
                key={supplier.id ?? supplier.name}
                supplier={supplier}
                supplierProducts={supplierProds}
              />
            );
          })}
        </div>
      </section>

      {/* Section 3: Popular Products */}
      {popularProducts.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {t("dashboard.mostOrderedThisWeek")}
              </p>
              <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#22252e]">
                {t("dashboard.popularProducts")}
              </h2>
            </div>
            <Link
              to="/horeca/products"
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-xs font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
            >
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("dashboard.browseProducts")}</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularProducts.map((product) => {
              const firstOption = getMarketplaceSellingOptions(product)[0];
              const inCartQty = (cartLines ?? [])
                .filter((l) => l.product.id === product.id)
                .reduce((sum, l) => sum + l.quantity, 0);
              return (
                <PopularProductCard
                  key={product.id}
                  product={product}
                  inCartQty={inCartQty}
                  onQuickAdd={
                    setCartLineQuantity && firstOption
                      ? () =>
                          setCartLineQuantity(
                            product,
                            firstOption,
                            inCartQty === 0
                              ? firstOption.minimumOrderQuantity
                              : inCartQty + 1,
                          )
                      : undefined
                  }
                />
              );
            })}
          </div>
        </section>
      ) : null}
    </DashboardPageContent>
  );
}
