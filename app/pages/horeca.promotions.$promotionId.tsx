import { ArrowLeft, ArrowRight, CalendarDays, Check, Gift, PackageCheck, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import {
  getBannerStyles,
  getPromotionGiftChoices,
  isPromotionActive,
  type MarketplacePromotion,
} from "~/entities/promotion";
import {
  getHorecaMarketplaceProducts,
  getMarketplaceOptionLabel,
  getMarketplaceSellingOptions,
  marketplaceProducts,
  type MarketplaceProduct,
} from "~/entities/product";
import { DashboardPageContent } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

const toneClasses = {
  green: "from-[#194d37] to-[#2f7751]",
  gold: "from-[#8e5709] to-[#c18517]",
  violet: "from-[#4f3a79] to-[#765ba7]",
  coral: "from-[#923d2d] to-[#c85d47]",
};

function formatDate(date: string, lang = "en") {
  if (!date) return "—";
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return "—";
  const locale = lang === "hy" ? "hy-AM" : lang === "ru" ? "ru-RU" : "en-US";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(parsed);
}

function EligibleProduct({
  productId,
  optionId,
  label,
  products,
}: {
  productId: string;
  optionId?: string;
  label: string;
  products: MarketplaceProduct[];
}) {
  const product = products.find((item) => item.id === productId);
  if (!product) return null;
  const option = optionId
    ? getMarketplaceSellingOptions(product).find((item) => item.id === optionId)
    : undefined;
  return (
    <div className="flex items-center gap-3 rounded-[16px] border border-[#e6e8ee] bg-white p-3.5">
      {product.image ? (
        <img src={product.image} alt="" className="h-11 w-11 rounded-[10px] object-cover ring-1 ring-[#e6e8ee]" />
      ) : (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#f7f8fa] text-[#8a8f9e]">
          <Tag className="h-5 w-5" />
        </div>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-[#22252e]">{product.title}</span>
        <span className="block truncate text-xs text-[#5e6270]">
          {product.supplier}
          {option ? ` · ${getMarketplaceOptionLabel(option)}` : ""}
        </span>
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-[#fff3f6] px-2.5 py-1 text-xs font-bold text-[#b83259]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
    </div>
  );
}

export default function HorecaPromotionDetailPage() {
  const { promotionId } = useParams();
  const { t, language } = useTranslation();
  const { promotions } = useOutletContext<{ promotions: MarketplacePromotion[] }>();
  const [catalogProducts, setCatalogProducts] = useState<MarketplaceProduct[]>([]);

  useEffect(() => {
    void getHorecaMarketplaceProducts().then(setCatalogProducts);
  }, []);

  const promotion = promotions.find((item) => item.id === promotionId);
  if (!promotion || !isPromotionActive(promotion)) {
    return (
      <DashboardPageContent>
        <div className="rounded-[24px] border border-dashed border-[#d6dae4] bg-white px-6 py-16 text-center">
          <h1 className="text-xl font-bold text-[#22252e]">{t("promotions.offerUnavailable")}</h1>
          <p className="mt-2 text-sm text-[#5e6270]">{t("promotions.offerUnavailableDesc")}</p>
          <Link
            to="/horeca/promotions"
            className="mt-5 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-content"
          >
            {t("promotions.backToPromotions")}
          </Link>
        </div>
      </DashboardPageContent>
    );
  }

  const promotionProducts = catalogProducts.length ? catalogProducts : marketplaceProducts;
  const triggerProduct = promotionProducts.find((product) => product.id === promotion.productIds[0]);
  const giftChoices = getPromotionGiftChoices(promotion);
  const isBuyXGetY = promotion.type === "BuyXGetY";
  const detailLink =
    isBuyXGetY && triggerProduct
      ? `/horeca/products/${triggerProduct.id}?promotion=${promotion.id}`
      : `/horeca/products?promotion=${promotion.id}`;

  const promotionTypeLabel = isBuyXGetY
    ? t("promotions.buyXGetY")
    : promotion.type === "FixedPrice"
      ? t("promotions.fixedPrice")
      : t("promotions.percentageDiscount");

  const bannerStyles = getBannerStyles(promotion.brandColorFallback, promotion.tone);

  return (
    <DashboardPageContent className="max-w-5xl pb-12">
      <Link
        to="/horeca/promotions"
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("promotions.allPromotions")}
      </Link>

      <section className="mt-5 overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
        <header
          style={!promotion.visualUrl && bannerStyles.containerStyle ? bannerStyles.containerStyle : undefined}
          className={`relative overflow-hidden bg-gradient-to-br px-6 py-8 text-white sm:px-9 sm:py-10 ${
            bannerStyles.containerClass || toneClasses[promotion.tone] || "from-[#194d37] to-[#2f7751]"
          }`}
        >
          {promotion.visualUrl ? (
            <>
              <img src={promotion.visualUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-0 bg-[#1d2230]/55" aria-hidden="true" />
            </>
          ) : null}
          <span className="absolute -right-14 -top-16 h-56 w-56 rounded-full border-[28px] border-white/10" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">{promotion.supplierName}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                {promotionTypeLabel}
              </span>
              {isBuyXGetY ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("promotions.freeGift")}
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">{promotion.title}</h1>
            <p className="mt-3 text-2xl font-extrabold tracking-[-0.025em]">{promotion.benefitLabel}</p>
          </div>
        </header>

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div>
            <h2 className="text-[17px] font-bold text-[#22252e]">{t("promotions.offerDetails")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#5e6270]">{promotion.description}</p>
            <div className="mt-6 rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                {t("promotions.conditions")}
              </p>
              <p className="mt-2 text-sm leading-6 text-[#3f4451]">{promotion.conditions}</p>
            </div>

            {isBuyXGetY ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[18px] border border-[#e6e8ee] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                    {t("promotions.buyX")}
                  </p>
                  <p className="mt-2 font-bold text-[#22252e]">
                    {promotion.buyQuantity} × {triggerProduct?.title ?? t("promotions.selectTriggerProduct")}
                  </p>
                  <p className="mt-1 text-xs text-[#5e6270]">{t("promotions.requiredPaidQuantity")}</p>
                </div>
                <div className="rounded-[18px] border border-[#fbd0dd] bg-[#fff3f6] p-4">
                  <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("promotions.getYFree")}
                  </p>
                  <p className="mt-2 font-bold text-[#22252e]">
                    {t("promotions.chooseGiftFromItems", {
                      quantity: promotion.giftQuantity ?? 1,
                      count: giftChoices.length,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-[#b83259]">{t("promotions.pickGiftOnProductPage")}</p>
                </div>
              </div>
            ) : null}

            <div className="mt-7 space-y-5">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
                  <PackageCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  {t("promotions.eligibleProducts")}
                </p>
                <div className="mt-3">
                  {triggerProduct ? (
                    <EligibleProduct
                      products={promotionProducts}
                      productId={triggerProduct.id}
                      optionId={promotion.triggerOptionId}
                      label={t("promotions.eligible")}
                    />
                  ) : null}
                </div>
              </div>

              {isBuyXGetY ? (
                <div>
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                    <Gift className="h-4 w-4" aria-hidden="true" />
                    {t("promotions.getY")}
                  </p>
                  <div className="mt-3 space-y-2">
                    {giftChoices.map((choice) => (
                      <EligibleProduct
                        products={promotionProducts}
                        key={`${choice.productId}-${choice.optionId}`}
                        productId={choice.productId}
                        optionId={choice.optionId}
                        label={t("promotions.eligible")}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <aside className="h-fit rounded-[20px] bg-[#1d2230] p-5 text-white">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {t("promotions.validity")}
            </p>
            <p className="mt-3 text-sm font-bold">{formatDate(promotion.startDate, language)}</p>
            <p className="mt-1 text-sm text-white/70">→ {formatDate(promotion.endDate, language)}</p>
            <Link
              to={detailLink}
              className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.3)] transition hover:brightness-105"
            >
              {isBuyXGetY ? t("promotions.chooseYourGift") : t("promotions.viewEligibleProducts")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-3 text-center text-xs leading-5 text-white/60">
              {t("promotions.recheckNotice")}
            </p>
          </aside>
        </div>
      </section>
    </DashboardPageContent>
  );
}
