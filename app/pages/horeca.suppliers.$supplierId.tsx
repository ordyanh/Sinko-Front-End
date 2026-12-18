import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  Gift,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingCart,
  Tag,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import {
  formatAmd,
  formatOrderDate,
  horecaOrderStatusClasses,
} from "~/entities/horeca";
import {
  formatMarketplacePrice,
  getHorecaMarketplaceProducts,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceProductPrice,
  getMarketplaceSellingOptions,
  mapBackendMarketplaceProduct,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import { type MarketplaceSupplier } from "~/entities/supplier";
import {
  getMarketplaceSupplierById as getBackendMarketplaceSupplierById,
  getMarketplaceSuppliers,
  getHorecaOrders as getBackendHorecaOrders,
} from "~/shared/api";
import { getLocalizedPromotionType, getVisibleSupplierPromotions } from "~/entities/promotion";
import { DashboardPageContent, Pagination } from "~/shared/ui";
import {
  getLocalizedCategoryName,
  getLocalizedOrderStatus,
  getLocalizedRegion,
  useTranslation,
} from "~/shared/lib/i18n";

function DetailLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#b83259] transition hover:text-primary"
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}

export default function HorecaSupplierDetailsPage() {
  const { t, language } = useTranslation();
  const { supplierId = "" } = useParams();
  const outletContext = useOutletContext<
    | {
        cartLines?: MarketplaceCartLine[];
        setCartLineQuantity?: (
          product: MarketplaceProduct,
          option: MarketplaceSellingOption,
          quantity: number,
        ) => void;
      }
    | undefined
  >();
  const cartLines = outletContext?.cartLines ?? [];
  const setCartLineQuantity = outletContext?.setCartLineQuantity;
  const [supplier, setSupplier] = useState<MarketplaceSupplier | null>(null);
  const [supplierProducts, setSupplierProducts] = useState<MarketplaceProduct[]>([]);
  const [productsPage, setProductsPage] = useState(1);
  const [productsPageSize] = useState(8);
  const [supplierOrders, setSupplierOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const pagedSupplierProducts = useMemo(() => {
    const start = (productsPage - 1) * productsPageSize;
    return (supplierProducts || []).slice(start, start + productsPageSize);
  }, [supplierProducts, productsPage, productsPageSize]);

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);

    const targetId = String(supplierId || "").toLowerCase();

    Promise.all([
      getBackendMarketplaceSupplierById(supplierId).catch(() => null),
      getHorecaMarketplaceProducts().catch(() => []),
      getBackendHorecaOrders().catch(() => []),
      getMarketplaceSuppliers().catch(() => []),
    ])
      .then(([res, catalog, orders, suppliersList]) => {
        if (!isActive) return;

        const rawSupplier: any = res?.supplier || res;
        const fromDirectory = (suppliersList || []).find(
          (s: any) => s?.id != null && String(s.id).toLowerCase() === targetId,
        );
        const fromCatalog = (catalog || []).find(
          (p: any) => p?.supplierId != null && String(p.supplierId).toLowerCase() === targetId,
        );

        const supplierFound =
          rawSupplier?.companyName || rawSupplier?.id
            ? rawSupplier
            : fromDirectory
            ? fromDirectory
            : fromCatalog
            ? {
                id: supplierId,
                companyName: fromCatalog.supplier || "Supplier",
                description: "",
                serviceArea: "Yerevan",
              }
            : null;

        if (supplierFound) {
          const suppName = supplierFound.companyName || supplierFound.name || "Supplier";
          const words = String(suppName || "S").trim().split(/\s+/).filter(Boolean);
          const initials =
            words.length > 1 && words[0]?.[0] && words[1]?.[0]
              ? (words[0][0] + words[1][0]).toUpperCase()
              : String(suppName).slice(0, 2).toUpperCase() || "SP";

          const rawCats =
            Array.isArray(supplierFound.productCategories) &&
            supplierFound.productCategories.length > 0
              ? supplierFound.productCategories
              : Array.isArray(res?.categories) && res.categories.length > 0
              ? res.categories
              : ["Produce", "General"];

          const categories: string[] = rawCats
            .map((c: any) =>
              typeof c === "string"
                ? c
                : c?.name || c?.categoryName || (c?.id != null ? `Category ${c.id}` : ""),
            )
            .filter((c: string): c is string => Boolean(c && typeof c === "string"));
          if (categories.length === 0) {
            categories.push("Produce", "General");
          }

          const serviceArea = supplierFound.serviceArea || supplierFound.address || "Yerevan";
          const suppPhone =
            supplierFound.phoneNumber ||
            supplierFound.phone ||
            fromDirectory?.phoneNumber ||
            fromDirectory?.phone ||
            "—";
          const suppEmail = supplierFound.email || fromDirectory?.email || "—";
          const suppContactName =
            (supplierFound.contactName && supplierFound.contactName !== suppName
              ? supplierFound.contactName
              : fromDirectory?.contactName && fromDirectory.contactName !== suppName
                ? fromDirectory.contactName
                : "") || "";

          const supp: MarketplaceSupplier = {
            id: String(supplierFound.id || supplierId),
            name: suppName,
            initials,
            logoClassName: "bg-[#fff3f6] text-primary",
            accentClassName: "bg-gradient-to-r from-[#e85d86] to-[#f48fb1]",
            categories,
            serviceArea,
            description: supplierFound.description || "",
            contactName: suppContactName,
            phone: suppPhone,
            email: suppEmail,
            address: supplierFound.address || fromDirectory?.address || serviceArea,
            deliveryWindow: "08:00-14:00",
            deliveryNote: "Next delivery slot available tomorrow",
            orderSupplierId: String(supplierFound.id || supplierId),
          };
          setSupplier(supp);

          const directProducts = Array.isArray(res?.products)
            ? res.products.map(mapBackendMarketplaceProduct)
            : [];

          const suppIdLower = String(supp.id || "").toLowerCase();
          const suppNameLower = String(supp.name || "").toLowerCase();

          const catalogProds = (catalog || []).filter((p: any) => {
            if (!p) return false;
            const pSuppId = p.supplierId != null ? String(p.supplierId).toLowerCase() : "";
            const pSuppName = p.supplier != null ? String(p.supplier).toLowerCase() : "";
            return (
              (pSuppId && suppIdLower && pSuppId === suppIdLower) ||
              (pSuppName && suppNameLower && pSuppName === suppNameLower)
            );
          });

          const combinedProds = [...directProducts];
          for (const cp of catalogProds) {
            if (!combinedProds.some((p) => String(p.id) === String(cp.id))) {
              combinedProds.push(cp);
            }
          }

          setSupplierProducts(combinedProds);

          const filteredOrders = (orders || [])
            .filter((o: any) => {
              if (!o) return false;
              const oSuppId = o.supplierId != null ? String(o.supplierId).toLowerCase() : "";
              const oSuppName = o.supplierName != null ? String(o.supplierName).toLowerCase() : "";
              return (
                (oSuppId && suppIdLower && oSuppId === suppIdLower) ||
                (oSuppName && suppNameLower && oSuppName === suppNameLower)
              );
            })
            .slice(0, 3);
          setSupplierOrders(filteredOrders);
        } else {
          setSupplier(null);
        }
      })
      .catch((err) => {
        console.error("Error loading supplier details:", err);
        if (isActive) setSupplier(null);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [supplierId]);

  if (isLoading) {
    return (
      <DashboardPageContent>
        <div className="rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-16 text-center text-sm font-medium text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          {t("suppliers.loadingSupplier")}
        </div>
      </DashboardPageContent>
    );
  }

  if (!supplier) {
    return (
      <DashboardPageContent>
        <section className="rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-16 text-center shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          <h1 className="text-2xl font-bold tracking-tight text-[#22252e]">{t("common.noResults")}</h1>
          <p className="mt-2 text-sm text-[#5e6270]">{t("suppliers.subtitle")}</p>
          <Link
            to="/horeca/suppliers"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-content transition hover:brightness-95"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("suppliers.backToSuppliers")}</span>
          </Link>
        </section>
      </DashboardPageContent>
    );
  }

  const supplierPromotions = getVisibleSupplierPromotions(supplier.name);
  const productsHref = `/horeca/products?supplier=${encodeURIComponent(supplier.name)}`;
  const ordersHref = `/horeca/orders?supplier=${encodeURIComponent(supplier.name)}`;

  return (
    <DashboardPageContent className="space-y-6 pb-12">
      <Link
        to="/horeca/suppliers"
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("suppliers.backToSuppliers")}
      </Link>

      {/* Pure White Supplier Profile Header Card (Figma 541:4520) */}
      <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-5">
            <div
              className="grid h-16 w-16 shrink-0 place-items-center rounded-[18px] bg-[#fff3f6] text-xl font-bold tracking-tight text-[#b83259]"
              role="img"
              aria-label={t("common.logoOf", { name: supplier.name })}
            >
              {supplier.initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {t("nav.supplierProfile")}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="break-words text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#22252e] sm:text-[30px]">
                  {supplier.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-1 text-[11px] font-semibold text-[#15803d]">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("suppliers.verified")}
                </span>
              </div>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-[#5e6270]">
                {supplier.description || t("suppliers.availableToReceiveOrders", { name: supplier.name })}
              </p>
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {supplier.categories.slice(0, 4).map((category) => (
                  <span
                    key={category}
                    className="rounded-full bg-[#f2f4f8] px-3 py-1 text-xs font-medium text-[#3f4451]"
                  >
                    {getLocalizedCategoryName(category, t)}
                  </span>
                ))}
                {supplier.categories.length > 4 ? (
                  <span className="rounded-full bg-[#f2f4f8] px-2.5 py-1 text-xs font-semibold text-[#5e6270] tabular-nums">
                    +{supplier.categories.length - 4}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid shrink-0 gap-3.5 border-t border-[#eef0f5] pt-5 lg:min-w-[260px] lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f7f8fa] text-[#5e6270]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#5e6270]">{t("suppliers.deliveryArea")}</p>
                <p className="truncate text-sm font-semibold text-[#22252e]">
                  {getLocalizedRegion(supplier.serviceArea, t)}
                  {supplier.address && supplier.address !== supplier.serviceArea
                    ? ` · ${getLocalizedRegion(supplier.address, t)}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f7f8fa] text-[#5e6270]">
                <Phone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#5e6270]">{t("suppliers.orderingContact")}</p>
                <a
                  className="block truncate text-sm font-semibold text-[#b83259] transition hover:underline"
                  href={supplier.phone && supplier.phone !== "—" ? `tel:${String(supplier.phone).replace(/\s+/g, "")}` : "#"}
                >
                  {supplier.phone && supplier.phone !== "—" ? supplier.phone : "—"}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f7f8fa] text-[#5e6270]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#5e6270]">{t("auth.email")}</p>
                <a
                  className="block truncate text-sm font-semibold text-[#22252e] transition hover:text-primary"
                  href={supplier.email && supplier.email !== "—" ? `mailto:${supplier.email}` : "#"}
                >
                  {supplier.email && supplier.email !== "—" ? supplier.email : "—"}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Current Catalogue: 4-Column Vertical Product Cards (Figma 541:4520) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
              {t("suppliers.currentCatalogue")}
            </p>
            <h2 className="mt-1 break-words text-[22px] font-bold tracking-[-0.02em] text-[#22252e]">
              {t("suppliers.productsFrom", { name: supplier.name })}
            </h2>
          </div>
          <DetailLink to={productsHref}>{t("suppliers.viewAllProducts")}</DetailLink>
        </div>

        {supplierProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {pagedSupplierProducts.map((product) => {
                const firstOption = getMarketplaceSellingOptions(product)[0];
                const inCartQty = cartLines
                  .filter((line) => line.product.id === product.id)
                  .reduce((sum, line) => sum + line.quantity, 0);
                return (
                  <article
                    key={product.id}
                    className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,41,0.04),0_8px_24px_rgba(15,23,41,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-[#fbd0dd] hover:shadow-[0_12px_28px_rgba(15,23,41,0.09)]"
                  >
                    <Link
                      to={`/horeca/products/${product.id}`}
                      className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#f7f8fa] p-3"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          alt={product.title}
                          className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <Package className="h-10 w-10 text-[#c6cbd6]" aria-hidden="true" />
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="truncate text-[11.5px] font-medium text-[#5e6270]">{supplier.name}</p>
                      <h3 className="mt-1 line-clamp-2 text-[14.5px] font-bold leading-snug tracking-tight text-[#22252e]">
                        <Link to={`/horeca/products/${product.id}`} className="transition hover:text-primary">
                          {product.title}
                        </Link>
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[#5e6270]">
                        {firstOption
                          ? getMarketplaceOptionLabel(firstOption, t)
                          : product.unit || `1 ${t("products.unitPieceShort")}`}
                      </p>

                      <div className="mt-auto pt-3.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[16px] font-extrabold tracking-tight text-[#22252e] tabular-nums">
                            {formatMarketplacePrice(getMarketplaceProductPrice(product), language)}
                          </span>
                          {firstOption ? (
                            <span className="text-[11px] font-medium text-[#5e6270]">
                              {getMarketplaceMinimumOrderLabel(firstOption, t)}
                            </span>
                          ) : null}
                        </div>

                        {setCartLineQuantity && firstOption ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCartLineQuantity(
                                product,
                                firstOption,
                                inCartQty > 0 ? inCartQty + 1 : firstOption.minimumOrderQuantity,
                              )
                            }
                            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.24)] transition hover:brightness-95 active:scale-[0.99]"
                          >
                            <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {inCartQty > 0
                                ? `${inCartQty} ${t("cart.inCart", "in cart")}`
                                : t("products.addToCart")}
                            </span>
                          </button>
                        ) : (
                          <Link
                            to={`/horeca/products/${product.id}`}
                            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-center text-[13px] font-semibold leading-[18px] text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.24)] transition hover:brightness-95"
                          >
                            <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t("products.addToCart")}</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {supplierProducts.length > productsPageSize ? (
              <Pagination
                page={productsPage}
                pageSize={productsPageSize}
                totalCount={supplierProducts.length}
                onPageChange={setProductsPage}
                itemName={t("nav.products")}
              />
            ) : null}
          </>
        ) : (
          <p className="rounded-[20px] border border-[#e6e8ee] bg-white px-6 py-8 text-sm text-[#5e6270]">
            {t("suppliers.noProductsListed")}
          </p>
        )}
      </section>

      {supplierPromotions.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {t("suppliers.supplierOffers")}
              </p>
              <h2 className="mt-1 break-words text-[22px] font-bold tracking-[-0.02em] text-[#22252e]">
                {t("suppliers.currentOffersFrom", { name: supplier.name })}
              </h2>
              <p className="mt-0.5 text-sm text-[#5e6270]">{t("suppliers.reviewSupplierPromotions")}</p>
            </div>
            <span className="rounded-full bg-[#fff3f6] px-3 py-1 text-xs font-semibold text-[#b83259]">
              {supplierPromotions.length} {t("suppliers.activeOffersCount")}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {supplierPromotions.map((promotion) => {
              const isBxgy = promotion.type === "BuyXGetY";
              const typeLabel = getLocalizedPromotionType(promotion.type, t);
              const dateLocale = language === "hy" ? "hy-AM" : language === "ru" ? "ru-RU" : "en-US";
              const formattedEnd =
                promotion.endDate && !isNaN(new Date(promotion.endDate).getTime())
                  ? `${t("promotions.validUntil")} ${new Intl.DateTimeFormat(dateLocale, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(promotion.endDate))}`
                  : t("promotions.noEndDate");

              return (
                <Link
                  key={promotion.id}
                  to={`/horeca/promotions/${promotion.id}`}
                  className="group flex items-center gap-4 rounded-[20px] border border-[#e6e8ee] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-[#fbd0dd] hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#fff3f6] text-primary">
                    {isBxgy ? (
                      <Gift className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Tag className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex min-h-[24px] items-center rounded-full bg-[#fff3f6] px-2.5 py-0.5 text-xs font-semibold text-[#b83259]">
                      {typeLabel}
                    </span>
                    <p className="mt-1.5 truncate text-sm font-semibold leading-5 text-[#22252e] group-hover:text-primary">
                      {promotion.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs leading-4 text-[#5e6270]">
                      {formattedEnd}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-[18px] w-[18px] shrink-0 text-[#8a8f9e] transition group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
        <div className="flex flex-col justify-between gap-4 border-b border-[#eef0f5] pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
              {t("suppliers.recentOrders")}
            </p>
            <h2 className="mt-1 break-words text-[20px] font-bold tracking-[-0.02em] text-[#22252e]">
              {t("suppliers.pastOrdersSupplier")}
            </h2>
          </div>
          <DetailLink to={ordersHref}>{t("suppliers.viewAllOrders")}</DetailLink>
        </div>

        {supplierOrders.length > 0 ? (
          <div className="mt-2 divide-y divide-[#eef0f5]">
            {supplierOrders.map((order) => (
              <Link
                key={order.id}
                to={`/horeca/orders/${order.id}`}
                className="group flex flex-wrap items-center justify-between gap-3 py-4 transition hover:px-2"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#f7f8fa] text-[#5e6270]">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#22252e] tabular-nums">
                      {order.orderNumber || order.orderNum || order.id}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5e6270]">
                      {order.placedAt ? formatOrderDate(order.placedAt, language) : "—"} ·{" "}
                      {(order.lines || order.items || []).length} {t("orders.items")}
                    </p>
                  </div>
                </div>
                <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      horecaOrderStatusClasses[order.status as keyof typeof horecaOrderStatusClasses] ??
                      "border-[#e6e8ee] bg-[#f7f8fa] text-[#5e6270]"
                    }`}
                  >
                    {getLocalizedOrderStatus(String(order.status), t, "horeca")}
                  </span>
                  <span className="text-sm font-bold text-[#22252e] tabular-nums">
                    {formatAmd(
                      ((order.lines || order.items || []) as any[]).reduce(
                        (total: number, line: any) =>
                          total +
                          (line.offeredPrice ?? line.price ?? line.unitPrice ?? 0) *
                            (line.offeredQuantity ?? line.quantity ?? line.count ?? 1),
                        0,
                      ),
                      language,
                    )}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#8a8f9e] transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm text-[#5e6270]">{t("suppliers.noOrdersPlaced")}</p>
        )}
      </section>
    </DashboardPageContent>
  );
}

export function ErrorBoundary({ error }: any) {
  const { t } = useTranslation();
  return (
    <DashboardPageContent>
      <section className="rounded-[24px] border border-[#fecaca] bg-[#fef2f2] p-6 text-[#22252e] sm:p-8">
        <h1 className="text-xl font-bold text-[#dc2626]">{t("suppliers.unableToDisplay")}</h1>
        <p className="mt-2 text-sm text-[#5e6270]">{t("suppliers.errorLoadingSupplier")}</p>
        {error instanceof Error ? (
          <p className="mt-3 rounded-[14px] bg-white p-3 font-mono text-xs text-[#991b1b]">
            {error.message}
          </p>
        ) : null}
        <div className="mt-6">
          <Link
            to="/horeca/suppliers"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-content transition hover:brightness-95"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("suppliers.backToSuppliers")}</span>
          </Link>
        </div>
      </section>
    </DashboardPageContent>
  );
}
