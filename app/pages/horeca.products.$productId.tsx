import { ArrowLeft, Check, Gift, Minus, Package, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams, useSearchParams } from "react-router";
import {
  formatMarketplacePrice,
  getHorecaMarketplaceProducts,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  mapBackendMarketplaceProduct,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import {
  getPromotionGiftChoices,
  getPromotionalPrice,
  getPromotionsForProduct,
} from "~/entities/promotion";
import { getMarketplaceProductById } from "~/shared/api/marketplace";
import { DashboardPageContent } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

type MarketplaceContext = {
  cartLines: MarketplaceCartLine[];
  promotionGiftProductIds: Record<string, string>;
  setCartLineQuantity: (
    product: MarketplaceProduct,
    option: MarketplaceSellingOption,
    quantity: number,
  ) => void;
  setPromotionGiftProductId: (promotionId: string, productId: string) => void;
};

export default function HorecaProductDetailPage() {
  const { t } = useTranslation();
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [isLoadingProduct, setIsLoadingProduct] = useState(true);
  const [productLoadError, setProductLoadError] = useState<string | null>(null);
  const product = products.find((item) => item.id === productId);
  const { cartLines, promotionGiftProductIds, setCartLineQuantity, setPromotionGiftProductId } =
    useOutletContext<MarketplaceContext>();
  const options = product ? getMarketplaceSellingOptions(product) : [];
  const [selectedOptionId, setSelectedOptionId] = useState(options[0]?.id ?? "");
  const [quantity, setQuantity] = useState(options[0]?.minimumOrderQuantity ?? 1);
  const [isAdded, setIsAdded] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      try {
        const catalog = await getHorecaMarketplaceProducts();
        if (!isCurrent) return;

        const found = catalog.find((item) => item.id === productId);
        if (!found && productId) {
          const direct = await getMarketplaceProductById(productId);
          if (direct && isCurrent) {
            const mapped = mapBackendMarketplaceProduct(direct);
            setProducts([...catalog, mapped]);
            return;
          }
        }
        setProducts(catalog);
      } catch {
        if (isCurrent) setProductLoadError(t("products.catalogUnavailable"));
      } finally {
        if (isCurrent) setIsLoadingProduct(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [productId, t]);

  useEffect(() => {
    const firstOption = options[0];
    setSelectedOptionId(firstOption?.id ?? "");
    setQuantity(firstOption?.minimumOrderQuantity ?? 1);
    setIsAdded(false);
  }, [productId, product?.id]);

  if (isLoadingProduct) {
    return (
      <DashboardPageContent className="max-w-5xl">
        <div className="rounded-[24px] border border-[#e6e8ee] bg-white px-6 py-16 text-center text-sm font-medium text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          {t("products.loadingProduct")}
        </div>
      </DashboardPageContent>
    );
  }

  if (!product) {
    return (
      <DashboardPageContent className="max-w-5xl">
        <div className="rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 py-16 text-center">
          <h1 className="text-xl font-bold text-[#22252e]">
            {productLoadError ? t("products.productUnavailable") : t("products.productNotFound")}
          </h1>
          {productLoadError ? <p className="mt-2 text-sm text-[#5e6270]">{productLoadError}</p> : null}
          <Link
            to="/horeca/products"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-content"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("products.backToProducts")}
          </Link>
        </div>
      </DashboardPageContent>
    );
  }

  const selectedOption = options.find((option) => option.id === selectedOptionId) ?? options[0];
  const { price, promotion: pricePromotion } = getPromotionalPrice(product, selectedOption);
  const requestedPromotionId = searchParams.get("promotion");
  const choicePromotion =
    getPromotionsForProduct(product.id).find(
      (promotion) =>
        promotion.id === requestedPromotionId &&
        promotion.type === "BuyXGetY" &&
        promotion.productIds[0] === product.id &&
        promotion.giftChoices?.length,
    ) ??
    getPromotionsForProduct(product.id).find(
      (promotion) =>
        promotion.type === "BuyXGetY" && promotion.productIds[0] === product.id && promotion.giftChoices?.length,
    );
  const activeChoicePromotion =
    choicePromotion && (!choicePromotion.triggerOptionId || choicePromotion.triggerOptionId === selectedOption.id)
      ? choicePromotion
      : undefined;
  const giftChoices = activeChoicePromotion ? getPromotionGiftChoices(activeChoicePromotion) : [];
  const selectedGiftProductId = activeChoicePromotion
    ? promotionGiftProductIds[activeChoicePromotion.id] ?? giftChoices[0]?.productId
    : undefined;

  function selectOption(option: MarketplaceSellingOption) {
    setSelectedOptionId(option.id);
    setQuantity(option.minimumOrderQuantity);
    setIsAdded(false);
  }

  function addToCart() {
    const productToAdd = product;
    if (!productToAdd || !selectedOption) return;
    if (activeChoicePromotion && selectedGiftProductId) {
      setPromotionGiftProductId(activeChoicePromotion.id, selectedGiftProductId);
    }
    const existingQuantity =
      cartLines.find((line) => line.product.id === productToAdd.id && line.option.id === selectedOption.id)
        ?.quantity ?? 0;
    setCartLineQuantity(productToAdd, selectedOption, existingQuantity + quantity);
    setIsAdded(true);
  }

  return (
    <DashboardPageContent className="max-w-6xl pb-12">
      <Link
        to="/horeca/products"
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("products.allProducts")}
      </Link>

      <section className="mt-5 overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
        <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)]">
          <div className="relative flex min-h-72 items-center justify-center overflow-hidden bg-[#f7f8fa] sm:min-h-88 lg:min-h-[32rem]">
            {product.image ? (
              <img src={product.image} alt={product.title} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <Package className="h-16 w-16 text-[#c6cbd6]" aria-hidden="true" />
            )}
            <div className="absolute inset-x-4 bottom-4 rounded-[18px] border border-white/80 bg-white/90 px-4 py-3 shadow-[0_10px_28px_rgba(15,23,42,0.12)] backdrop-blur-md sm:inset-x-auto sm:bottom-6 sm:left-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                {product.category}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#22252e]">
                {t("products.suppliedBy", { supplier: product.supplier })}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#fff3f6] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#b83259]">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-3 py-1 text-xs font-semibold text-[#15803d]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {t("suppliers.verified")}
              </span>
            </div>

            <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#22252e] sm:text-[32px]">
              {product.title}
            </h1>
            <p className="mt-2 text-sm font-medium text-[#5e6270]">
              {t("products.suppliedBy", { supplier: product.supplier })} · 08:00–12:00
            </p>
            <p className="mt-1.5 text-sm leading-6 text-[#5e6270]">{t("products.formatPrepSchedule")}</p>

            <div className="mt-6 flex flex-col items-start gap-2 border-y border-[#eef0f5] py-4 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between">
              <div>
                <p className="whitespace-nowrap text-[26px] font-extrabold tracking-tight text-[#22252e] tabular-nums">
                  {formatMarketplacePrice(price)}
                </p>
                <p className="mt-0.5 text-xs text-[#5e6270]">
                  {t("products.perUnit", { unit: getMarketplaceOptionLabel(selectedOption) })} ·{" "}
                  {getMarketplaceMinimumOrderLabel(selectedOption)}
                </p>
              </div>
              {pricePromotion ? (
                <span className="rounded-full border border-[#fbd0dd] bg-[#fff3f6] px-3 py-1 text-xs font-bold text-[#b83259]">
                  {pricePromotion.benefitLabel}
                </span>
              ) : null}
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm font-bold text-[#22252e]">{t("products.chooseSellingUnit")}</legend>
              <div className="mt-3 grid gap-2.5">
                {options.map((option) => {
                  const active = option.id === selectedOption.id;
                  const optionPrice = getPromotionalPrice(product, option).price;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => selectOption(option)}
                      className={`flex items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left transition ${
                        active
                          ? "border-[#fbd0dd] bg-[#fff3f6] ring-1 ring-primary/30"
                          : "border-[#e6e8ee] hover:border-[#fbd0dd]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-[10px] ${
                            active ? "bg-primary text-primary-content" : "bg-[#f7f8fa] text-[#5e6270]"
                          }`}
                        >
                          <Package className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block break-words text-sm font-semibold text-[#22252e]">
                            {getMarketplaceOptionLabel(option)}
                          </span>
                          <span className="mt-0.5 block text-xs text-[#5e6270]">
                            {getMarketplaceMinimumOrderLabel(option)}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-sm font-bold text-[#22252e] tabular-nums">
                        {formatMarketplacePrice(optionPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </div>

        <div className="border-t border-[#eef0f5] bg-[#f7f8fa] p-6 sm:p-8">
          {activeChoicePromotion ? (
            <section
              className="mb-5 rounded-[20px] border border-[#ddd6fe] bg-[#f5f3ff] p-5"
              aria-labelledby="gift-choice-heading"
            >
              <div className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#6d28d9] text-white">
                  <Gift className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d28d9]">
                    {t("products.buyXGetY")}
                  </p>
                  <h2 id="gift-choice-heading" className="mt-0.5 text-lg font-bold tracking-tight text-[#22252e]">
                    {activeChoicePromotion.benefitLabel}
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-[#5b21b6]">
                    {t("products.buyXGetYSubtitle", {
                      quantity: activeChoicePromotion.buyQuantity,
                      unit: getMarketplaceOptionLabel(selectedOption),
                    })}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {giftChoices.map((choice) => {
                  const giftProduct = products.find((item) => item.id === choice.productId);
                  if (!giftProduct) return null;
                  const active = selectedGiftProductId === choice.productId;
                  return (
                    <button
                      key={choice.productId}
                      type="button"
                      onClick={() => setPromotionGiftProductId(activeChoicePromotion.id, choice.productId)}
                      aria-pressed={active}
                      className={`relative flex items-center gap-3 rounded-[16px] border p-3 text-left transition ${
                        active
                          ? "border-[#7c3aed] bg-white shadow-sm ring-1 ring-[#c4b5fd]"
                          : "border-[#e9d5ff] bg-white/70 hover:border-[#c4b5fd]"
                      }`}
                    >
                      {giftProduct.image ? (
                        <img src={giftProduct.image} alt="" className="h-12 w-12 shrink-0 rounded-[10px] object-cover" />
                      ) : (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-[#f7f8fa] text-[#8a8f9e]">
                          <Gift className="h-5 w-5" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-bold text-[#22252e]">{giftProduct.title}</span>
                        <span className="mt-0.5 block text-xs text-[#5e6270]">
                          {getMarketplaceOptionLabel(
                            getMarketplaceSellingOptions(giftProduct).find((option) => option.id === choice.optionId) ??
                              getMarketplaceSellingOptions(giftProduct)[0],
                          )}
                        </span>
                      </span>
                      {active ? (
                        <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-[#6d28d9] text-white">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs font-medium text-[#6d28d9]">{t("products.giftAddedNote")}</p>
            </section>
          ) : choicePromotion ? (
            <div className="mb-5 rounded-[16px] border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
              <span className="font-bold">{t("products.giftOffer")}</span>{" "}
              {choicePromotion.conditions || choicePromotion.benefitLabel}
            </div>
          ) : null}

          <div className="flex flex-col gap-4 rounded-[20px] border border-[#e6e8ee] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <div>
                <p className="text-sm font-bold text-[#22252e]">{t("products.quantity")}</p>
                <p className="mt-0.5 text-xs text-[#5e6270]">{getMarketplaceMinimumOrderLabel(selectedOption)}</p>
              </div>
              <div className="inline-flex h-10 items-center rounded-full border border-[#fbd0dd] bg-white px-1">
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(selectedOption.minimumOrderQuantity, current - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary transition hover:bg-[#fff3f6]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-9 text-center text-sm font-bold text-[#22252e] tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => current + 1)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary transition hover:bg-[#fff3f6]"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="flex flex-col items-stretch gap-2 sm:items-end">
              <p className="text-sm text-[#5e6270]">
                {t("products.subtotal")}{" "}
                <span className="ml-1 whitespace-nowrap font-extrabold text-[#22252e] tabular-nums">
                  {formatMarketplacePrice(price * quantity)}
                </span>
              </p>
              <button
                type="button"
                onClick={addToCart}
                className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-6 text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                {isAdded
                  ? t("products.addedToCart")
                  : `${t("products.addToCart")} — ${formatMarketplacePrice(price * quantity)}`}
              </button>
            </div>
          </div>
        </div>
      </section>
    </DashboardPageContent>
  );
}
