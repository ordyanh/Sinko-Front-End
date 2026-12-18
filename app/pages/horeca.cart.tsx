import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  Minus,
  PackageOpen,
  Phone,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { useEffect, useState } from "react";
import {
  formatMarketplacePrice,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  groupMarketplaceCartLinesBySupplier,
  marketplaceProducts,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import { getLocalizedPromotionType, getPromotionalPrice, type PromotionReward } from "~/entities/promotion";
import { DashboardPageContent } from "~/shared/ui";
import { useToast } from "~/shared/ui/toast";
import { getApprovedActiveDeliveryAddresses, type StoredDeliveryAddress } from "~/shared/lib/indexed-db";
import { translateValidationMessage, useTranslation } from "~/shared/lib/i18n";

export default function HorecaCartPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deliveryAddresses, setDeliveryAddresses] = useState<StoredDeliveryAddress[]>([]);
  const [selectedDeliveryAddressId, setSelectedDeliveryAddressId] = useState("");
  const [isLoadingDeliveryAddresses, setIsLoadingDeliveryAddresses] = useState(true);
  const [deliveryAddressError, setDeliveryAddressError] = useState<string>();
  const {
    cartLines,
    catalogProducts,
    promotionRewards,
    removePromotionGift,
    completeOrder,
    setCartLineQuantity,
  } = useOutletContext<{
    cartLines: MarketplaceCartLine[];
    catalogProducts: MarketplaceProduct[];
    promotionRewards: PromotionReward[];
    removePromotionGift: (promotionId: string, quantity: number) => void;
    completeOrder: (deliveryAddressId: string) => Promise<void>;
    setCartLineQuantity: (
      product: MarketplaceProduct,
      option: MarketplaceSellingOption,
      quantity: number,
    ) => void;
  }>();
  const giftItemCount = promotionRewards.reduce((total, reward) => total + reward.quantity, 0);
  const cartSupplierGroups = groupMarketplaceCartLinesBySupplier(cartLines);
  const total = cartLines.reduce(
    (sum, line) => sum + getPromotionalPrice(line.product, line.option).price * line.quantity,
    0,
  );

  const firstSupplierId = cartLines[0]?.product.supplierId;

  useEffect(() => {
    let isCurrent = true;

    void getApprovedActiveDeliveryAddresses(firstSupplierId)
      .then((addresses) => {
        if (!isCurrent) return;
        setDeliveryAddresses(addresses);
        if (addresses.length > 0) {
          setSelectedDeliveryAddressId((curr) => {
            if (curr && addresses.some((a) => a.id === curr)) return curr;
            return addresses[0].id;
          });
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setDeliveryAddressError(
            error instanceof Error && error.message ? error.message : "__LOAD_ADDRESSES_ERROR__",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingDeliveryAddresses(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [firstSupplierId]);

  async function handleCompleteOrder() {
    const addressToUse = selectedDeliveryAddressId || deliveryAddresses[0]?.id;
    if (!addressToUse) {
      showToast({
        title: t("cart.chooseAddressError"),
        description: t("cart.chooseAddressErrorDesc"),
        variant: "error",
      });
      return;
    }
    setIsSubmitting(true);
    try {
      await completeOrder(addressToUse);
      showToast({
        title: t("cart.orderPlacedTitle"),
        description: t("cart.orderPlacedDesc"),
        variant: "success",
      });
      navigate("/horeca/orders");
    } catch (error) {
      showToast({
        title: t("cart.orderFailedTitle"),
        description:
          error instanceof Error
            ? translateValidationMessage(error.message, t) ?? error.message
            : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DashboardPageContent className="space-y-6 pb-12">
      <div>
        <Link
          to="/horeca/products"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("cart.continueBrowsing")}
        </Link>

        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
            {t("cart.orderReview")}
          </p>
          <h1 className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {t("cart.title")}
          </h1>
          <p className="mt-1 text-sm text-[#5e6270]">
            {t("cart.selectDeliveryAddressDesc")}
          </p>
        </div>
      </div>

      {cartLines.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-5">
            {cartSupplierGroups.map(({ supplier, lines, itemCount: groupItemCount }) => {
              const supplierTotal = lines.reduce(
                (sum, line) => sum + getPromotionalPrice(line.product, line.option).price * line.quantity,
                0,
              );
              const supplierGiftRewards = promotionRewards.filter(
                (reward) =>
                  (catalogProducts.find((product) => product.id === reward.productId) ??
                    marketplaceProducts.find((product) => product.id === reward.productId))?.supplier === supplier,
              );

              return (
                <section
                  key={supplier}
                  aria-label={t("common.productsOf", { name: supplier })}
                  className="overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]"
                >
                  <div className="flex items-center gap-3 border-b border-[#eef0f5] px-6 py-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#fff3f6] text-primary">
                      <Store className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-bold text-[#22252e]">{supplier}</h2>
                      <p className="text-xs text-[#5e6270]">
                        {groupItemCount} {t("orders.items")}
                      </p>
                    </div>
                  </div>

                  <ul className="divide-y divide-[#eef0f5]">
                    {lines.map(({ product, option, quantity }) => {
                      const { price: unitPrice, promotion: pricePromotion } = getPromotionalPrice(product, option);
                      return (
                        <li
                          key={`${product.id}-${option.id}`}
                          className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded-[12px] bg-[#f7f8fa] object-contain p-1 ring-1 ring-[#eef0f5]"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#f7f8fa] text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
                                <PackageOpen className="h-5 w-5" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <Link
                                to={`/horeca/products/${product.id}`}
                                className="block truncate text-sm font-bold text-[#22252e] transition hover:text-primary"
                              >
                                {product.title}
                              </Link>
                              <p className="mt-0.5 text-xs text-[#5e6270]">
                                {getMarketplaceOptionLabel(option, t)} · {formatMarketplacePrice(unitPrice, language)} ·{" "}
                                {getMarketplaceMinimumOrderLabel(option, t)}
                              </p>
                              {pricePromotion ? (
                                <p className="mt-0.5 text-xs font-semibold text-[#b83259]">
                                  {t("cart.appliedEach", {
                                    type: getLocalizedPromotionType(pricePromotion.type, t),
                                    price: formatMarketplacePrice(option.price, language),
                                  })}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <div className="inline-flex h-8 items-center rounded-full border border-[#fbd0dd] bg-white px-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setCartLineQuantity(
                                    product,
                                    option,
                                    quantity <= option.minimumOrderQuantity ? 0 : quantity - 1,
                                  )
                                }
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary transition hover:bg-[#fff3f6]"
                                aria-label={`${t("common.decreaseQuantity")}: ${product.title}`}
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-7 px-1 text-center text-xs font-bold text-[#22252e] tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => setCartLineQuantity(product, option, quantity + 1)}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary transition hover:bg-[#fff3f6]"
                                aria-label={`${t("common.increaseQuantity")}: ${product.title}`}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="min-w-24 text-right">
                              <p className="text-sm font-bold text-[#22252e] tabular-nums">
                                {formatMarketplacePrice(unitPrice * quantity, language)}
                              </p>
                              {pricePromotion ? (
                                <p className="text-xs text-[#8a8f9e] line-through tabular-nums">
                                  {formatMarketplacePrice(option.price * quantity, language)}
                                </p>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={() => setCartLineQuantity(product, option, 0)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8a8f9e] transition hover:bg-[#fef2f2] hover:text-[#dc2626]"
                              aria-label={t("common.removeItem", { name: product.title })}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}

                    {supplierGiftRewards.map((reward) => {
                      const giftProduct =
                        catalogProducts.find((product) => product.id === reward.productId) ??
                        marketplaceProducts.find((product) => product.id === reward.productId);
                      const giftOption = giftProduct
                        ? getMarketplaceSellingOptions(giftProduct).find((option) => option.id === reward.optionId) ??
                          getMarketplaceSellingOptions(giftProduct)[0]
                        : undefined;
                      if (!giftProduct || !giftOption) return null;
                      return (
                        <li
                          key={`${reward.promotion.id}-${reward.productId}`}
                          className="flex flex-wrap items-center justify-between gap-4 bg-[#fff9fb] px-6 py-4"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#fff3f6] text-primary ring-1 ring-[#fbd0dd]">
                              <Gift className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#22252e]">{giftProduct.title}</p>
                              <p className="mt-0.5 text-xs font-semibold text-[#b83259]">
                                {t("cart.bxgyReward")} ·{" "}
                                {t("cart.freeUnits", {
                                  quantity: reward.quantity,
                                  unit: reward.quantity === 1 ? t("common.unit") : t("common.units"),
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => removePromotionGift(reward.promotion.id, reward.quantity)}
                              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 py-1.5 text-center text-xs font-semibold text-[#3f4451] transition hover:border-[#fbd0dd] hover:bg-[#fff3f6] hover:text-[#b83259]"
                              aria-label={t("common.removeItem", { name: giftProduct.title })}
                            >
                              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{t("cart.removeReward")}</span>
                            </button>
                            <span className="text-sm font-bold text-[#15803d]">{t("common.free", "Free")}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="flex items-center justify-between border-t border-[#eef0f5] bg-[#fafbfe] px-6 py-3.5 text-sm">
                    <span className="font-medium text-[#5e6270]">{t("common.subtotal")}</span>
                    <span className="font-bold text-[#22252e] tabular-nums">
                      {formatMarketplacePrice(supplierTotal, language)}
                    </span>
                  </div>
                </section>
              );
            })}
          </div>

          <aside className="h-fit space-y-5">
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                {t("cart.selectDeliveryAddress")}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-[#5e6270]">
                {t("cart.selectDeliveryAddressDesc")}
              </p>

              {isLoadingDeliveryAddresses ? (
                <p className="mt-4 text-sm text-[#5e6270]">{t("cart.loadingAddresses")}</p>
              ) : deliveryAddressError ? (
                <p className="mt-4 text-sm leading-6 text-[#dc2626]">
                  {deliveryAddressError === "__LOAD_ADDRESSES_ERROR__"
                    ? t("settings.loadDeliveryAddressesError")
                    : translateValidationMessage(deliveryAddressError, t)}
                </p>
              ) : deliveryAddresses.length === 0 ? (
                <p className="mt-4 text-sm leading-6 text-[#dc2626]">{t("cart.noAddressesAvailable")}</p>
              ) : (
                <fieldset className="mt-4 space-y-2.5" aria-label={t("cart.selectDeliveryAddress")}>
                  <legend className="sr-only">{t("cart.selectDeliveryAddress")}</legend>
                  {deliveryAddresses.map((address) => {
                    const isSelected = selectedDeliveryAddressId === address.id;
                    return (
                      <label
                        key={address.id}
                        className={`block cursor-pointer rounded-[16px] border p-3.5 transition ${
                          isSelected
                            ? "border-[#fbd0dd] bg-[#fff7f9] ring-1 ring-[#fbd0dd]"
                            : "border-[#e6e8ee] bg-white hover:border-[#fbd0dd]"
                        }`}
                      >
                        <span className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="delivery-address"
                            value={address.id}
                            checked={isSelected}
                            onChange={() => setSelectedDeliveryAddressId(address.id)}
                            className="mt-1 h-4 w-4 border-[#d6dae4] accent-[#e85d86] focus:ring-primary"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-[#22252e]">
                              {address.label ?? t("cart.selectDeliveryAddress")}
                            </span>
                            <span className="mt-0.5 block text-xs leading-5 text-[#5e6270]">
                              {address.fullAddress}
                            </span>
                            {address.contactPerson || address.contactPhone ? (
                              <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#8a8f9e]">
                                {address.contactPerson ? (
                                  <span className="inline-flex items-center gap-1">
                                    <UserRound className="h-3 w-3" aria-hidden="true" />
                                    {address.contactPerson}
                                  </span>
                                ) : null}
                                {address.contactPhone ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3" aria-hidden="true" />
                                    {address.contactPhone}
                                  </span>
                                ) : null}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}

              <Link
                to="/horeca/settings/company-information"
                className="mt-3.5 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[#fbd0dd] bg-[#fff3f6]/50 px-4 py-2 text-center text-xs font-semibold text-[#b83259] transition hover:bg-[#fff3f6]"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("settings.addDeliveryAddress")}</span>
              </Link>
            </section>

            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                {t("cart.orderSummary")}
              </p>

              <dl className="mt-4 space-y-2.5 text-sm">
                {cartSupplierGroups.map(({ supplier, lines }) => {
                  const groupSubtotal = lines.reduce(
                    (sum, line) => sum + getPromotionalPrice(line.product, line.option).price * line.quantity,
                    0,
                  );
                  return (
                    <div key={supplier} className="flex items-center justify-between gap-3">
                      <dt className="truncate text-[#5e6270]">{supplier}</dt>
                      <dd className="shrink-0 font-semibold text-[#22252e] tabular-nums">
                        {formatMarketplacePrice(groupSubtotal, language)}
                      </dd>
                    </div>
                  );
                })}
                {giftItemCount > 0 ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#5e6270]">{t("cart.freeReward")}</dt>
                    <dd className="font-semibold text-[#15803d] tabular-nums">
                      {giftItemCount} {t("orders.items")}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-[#eef0f5] pt-4">
                <span className="text-sm font-semibold text-[#22252e]">{t("cart.productsTotal")}</span>
                <span className="text-[22px] font-extrabold tracking-tight text-[#22252e] tabular-nums">
                  {formatMarketplacePrice(total, language)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleCompleteOrder()}
                disabled={
                  isSubmitting ||
                  isLoadingDeliveryAddresses ||
                  (!selectedDeliveryAddressId && deliveryAddresses.length === 0)
                }
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isSubmitting ? t("cart.placingOrder") : t("cart.checkout")}</span>
              </button>
            </section>
          </aside>
        </div>
      ) : (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-[#fff3f6] text-primary">
            <ShoppingCart className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#22252e]">{t("cart.emptyCart")}</h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-[#5e6270]">{t("cart.emptyCartDescription")}</p>
          <Link
            to="/horeca/products"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-center text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95"
          >
            <PackageOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("cart.browseCatalog")}</span>
          </Link>
        </div>
      )}
    </DashboardPageContent>
  );
}
