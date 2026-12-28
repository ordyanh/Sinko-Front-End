import { useEffect, useState } from "react";
import { Sparkles, Tag } from "lucide-react";
import { useOutletContext } from "react-router";
import {
  getHorecaMarketplacePromotions,
  isPromotionVisibleInList,
  PromotionCard,
  type MarketplacePromotion,
} from "~/entities/promotion";
import { DashboardPageContent } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

export default function HorecaPromotionsPage() {
  const { t } = useTranslation();
  const outletCtx = useOutletContext<{ promotions?: MarketplacePromotion[] }>() ?? {};
  const [promotionsList, setPromotionsList] = useState<MarketplacePromotion[]>(
    outletCtx.promotions ?? [],
  );
  const [selectedType, setSelectedType] = useState<string>("All");
  const [isLoading, setIsLoading] = useState(!outletCtx.promotions?.length);

  useEffect(() => {
    let isActive = true;

    async function loadPromos() {
      try {
        const promos = await getHorecaMarketplacePromotions();
        if (isActive) {
          setPromotionsList(promos);
        }
      } catch (err) {
        console.warn("Failed to load promotions:", err);
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    if (!outletCtx.promotions || outletCtx.promotions.length === 0) {
      void loadPromos();
    } else {
      setPromotionsList(outletCtx.promotions);
      setIsLoading(false);
    }

    return () => {
      isActive = false;
    };
  }, [outletCtx.promotions]);

  const allListedPromotions = promotionsList.filter(isPromotionVisibleInList);
  const listedPromotions =
    selectedType === "All"
      ? allListedPromotions
      : allListedPromotions.filter((p) => p.type === selectedType);

  const promoFilterTabs = [
    { id: "All", label: t("common.all"), count: allListedPromotions.length },
    {
      id: "BuyXGetY",
      label: t("products.buyXGetY"),
      count: allListedPromotions.filter((p) => p.type === "BuyXGetY").length,
    },
    {
      id: "Percentage",
      label: t("promotions.percentageDiscount"),
      count: allListedPromotions.filter((p) => p.type === "Percentage").length,
    },
    {
      id: "FixedPrice",
      label: t("promotions.fixedPrice"),
      count: allListedPromotions.filter((p) => p.type === "FixedPrice").length,
    },
  ];

  return (
    <DashboardPageContent className="pb-12">
      {/* Unified White Card with Top Rose Blush Header Band (Figma 362:1886) */}
      <div className="overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
        <section className="relative overflow-hidden border-b border-[#eef0f5] bg-gradient-to-br from-[#fff1f5] via-[#fdf5f8] to-[#fbf9fa] px-6 py-7 sm:px-8 sm:py-8 dark:border-slate-800 dark:from-[#261423] dark:via-[#1a1829] dark:to-[#131b2a]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#fcd4de]/45 blur-3xl dark:bg-[#e85d86]/20"
          />

          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#b83259]">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                {t("dashboard.supplierPromotions")}
              </div>
              <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#22252e] sm:text-[32px]">
                {t("promotions.title")}
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-[#5e6270]">
                {t("promotions.subtitle")}
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-[#5e6270]">
              <span className="font-bold text-[#22252e] tabular-nums">
                {isLoading ? "..." : listedPromotions.length}
              </span>{" "}
              {t("nav.promotions")}
            </p>

            {allListedPromotions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {promoFilterTabs.map((tab) => {
                  const active = selectedType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedType(tab.id)}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-primary bg-primary text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.22)]"
                          : "border-[#e6e8ee] bg-white text-[#3f4451] hover:border-[#fbd0dd] hover:bg-[#fff3f6]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active ? "bg-white/20 text-white" : "bg-[#f2f4f8] text-[#5e6270]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center rounded-[20px] border border-[#e6e8ee] bg-[#fafbfe] text-sm font-medium text-[#5e6270]">
              {t("common.loading", "Loading...")}
            </div>
          ) : listedPromotions.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {listedPromotions.map((promotion, idx) => (
                <PromotionCard key={promotion.id} promotion={promotion} index={idx} />
              ))}
            </div>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-[20px] border border-dashed border-[#e6e8ee] bg-white p-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-[16px] bg-[#fff3f6] text-primary">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-bold text-[#22252e]">
                {t("promotions.noPromotionsAvailable", "No active promotions available right now.")}
              </h3>
              <p className="mt-1 max-w-md text-sm text-[#5e6270]">
                {t("promotions.checkBackSoon", "Check back soon for new supplier offers and discounts.")}
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardPageContent>
  );
}
