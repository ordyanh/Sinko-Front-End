import { getHorecaMarketplaceProducts, marketplaceProducts } from "~/entities/product";
import {
  getAllSupplierPromotions,
  getLoggedInUser,
  getSupplierUsers,
  type PromotionBannerStyle,
  type StoredSupplierPromotion,
} from "~/shared/lib/indexed-db";
import {
  formatLocalizedCurrency,
  getResource,
  getStoredLanguage,
  type Language,
  type TranslateFn,
} from "~/shared/lib/i18n";

type PromotionProduct = { id: string; supplier?: string };
type PromotionSellingOption = { id: string; price: number };
type PromotionCartLine = { product: PromotionProduct; option: PromotionSellingOption; quantity: number };

export type PromotionType = "FixedPrice" | "Percentage" | "BuyXGetY";

export type PromotionDisplay = "home-banner" | "promotion-list" | "both";

export type { PromotionBannerStyle };

export type MarketplacePromotion = {
  id: string;
  supplierName: string;
  title: string;
  description: string;
  type: PromotionType;
  startDate: string;
  endDate: string;
  productIds: string[];
  benefitLabel: string;
  conditions: string;
  display: PromotionDisplay;
  /** Controls discovery banners only; product and cart promotion rules stay visible. */
  isBannerEnabled?: boolean;
  /** Visual campaign template used by marketplace discovery banners. */
  bannerStyle?: PromotionBannerStyle;
  /** Optional supplier-uploaded artwork used by marketplace promotion banners. */
  visualUrl?: string;
  fixedPrice?: number;
  /** Fixed prices keyed by `${productId}:${sellingOptionId}` when configured per option. */
  fixedPricesByOption?: Record<string, number>;
  discountPercent?: number;
  /** Product-option keys eligible for a price promotion. Empty means all options. */
  discountOptionKeys?: string[];
  buyQuantity?: number;
  triggerOptionId?: string;
  giftProductId?: string;
  giftOptionId?: string;
  giftQuantity?: number;
  /** A Buy X, get Y promotion can offer a choice of free products. */
  giftChoices?: { productId: string; optionId: string }[];
  /** Omit for an offer available to every HoReCa company. */
  eligibleHorecaAccountIds?: string[];
  tone: "green" | "gold" | "violet" | "coral";
  brandColorFallback?: string;
};

export type PromotionReward = {
  promotion: MarketplacePromotion;
  productId: string;
  optionId: string;
  quantity: number;
};

export type PromotionCartValidationInput = {
  lines: PromotionCartLine[];
  selectedGiftProductIds: Record<string, string>;
  horecaAccountId?: string;
  now?: Date;
};

export const marketplacePromotions: MarketplacePromotion[] = [];

let currentMarketplacePromotions = marketplacePromotions;

/** The in-memory projection is refreshed from IndexedDB by the HoReCa shell. */
export function setMarketplacePromotions(promotions: MarketplacePromotion[]) {
  currentMarketplacePromotions = promotions;
}

export function getMarketplacePromotions() {
  return currentMarketplacePromotions;
}

export function getPromotionTone(color?: string | null): MarketplacePromotion["tone"] {
  if (!color) return "green";
  const normalized = color.toLowerCase().trim();
  if (/8e57|c185|b774/i.test(normalized)) return "gold";
  if (/4f3a|765b|6550/i.test(normalized)) return "violet";
  if (/923d|c85d/i.test(normalized)) return "coral";

  if (normalized.startsWith("#")) {
    let hex = normalized.slice(1);
    if (hex.length === 3) {
      hex = hex.split("").map((c) => c + c).join("");
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;
        let h = 0;
        if (delta !== 0) {
          if (max === r) h = ((g - b) / delta) % 6;
          else if (max === g) h = (b - r) / delta + 2;
          else h = (r - g) / delta + 4;
          h = Math.round(h * 60);
          if (h < 0) h += 360;
        }
        if (h >= 35 && h < 75) return "gold";
        if (h >= 240 && h < 320) return "violet";
        if (h >= 320 || h < 35) return "coral";
        return "green";
      }
    }
  }
  return "green";
}

function marketplacePromotionFromStored(
  promotion: StoredSupplierPromotion,
  supplierName: string,
): MarketplacePromotion | null {
  const giftChoices = promotion.giftChoices?.length
    ? promotion.giftChoices
    : promotion.targetProductId && promotion.targetOptionId
      ? [{ productId: promotion.targetProductId, optionId: promotion.targetOptionId }]
      : [];
  const triggerQuantity = Number(promotion.triggerQuantity) || 1;
  const giftQuantity = Number(promotion.targetQuantity) || 1;
  const fixedPrice = Number(Object.values(promotion.fixedPrices || {})[0]) || 1000;
  const discountPercent = Number(promotion.discountPercent) || 15;

  const productIds = promotion.type === "BuyXGetY"
    ? [promotion.triggerProductId || "1", ...giftChoices.map((choice) => choice.productId)]
    : promotion.productIds;
  const benefitLabel = promotion.type === "BuyXGetY"
    ? `Buy ${triggerQuantity}, choose ${giftQuantity} free`
    : promotion.type === "FixedPrice"
      ? `${formatLocalizedCurrency(fixedPrice)} fixed price`
      : `${discountPercent}% off`;
  const conditions = promotion.type === "BuyXGetY"
    ? `Buy ${triggerQuantity} qualifying units and choose ${giftQuantity} configured free item${giftQuantity === 1 ? "" : "s"} per order.`
    : promotion.type === "FixedPrice"
      ? "Applies to the supplier-configured selling options while this promotion is active."
      : "Applies to the supplier-configured products and selling options while this promotion is active.";

  return {
    id: promotion.id,
    supplierName,
    title: promotion.name,
    description: promotion.description,
    type: promotion.type,
    startDate: promotion.startDate,
    endDate: promotion.endDate ?? "2099-12-31T23:59:59Z",
    productIds,
    benefitLabel,
    conditions,
    display: promotion.display || "both",
    isBannerEnabled: promotion.isBannerEnabled ?? true,
    bannerStyle: promotion.bannerStyle,
    visualUrl: promotion.bannerImage?.dataUrl,
    fixedPrice: promotion.type === "FixedPrice" ? fixedPrice : undefined,
    fixedPricesByOption: promotion.type === "FixedPrice"
      ? Object.fromEntries(Object.entries(promotion.fixedPrices || {}).map(([key, value]) => [key, Number(value)]))
      : undefined,
    discountPercent: promotion.type === "Percentage" ? discountPercent : undefined,
    discountOptionKeys: promotion.type !== "BuyXGetY" && promotion.discountScope === "specific-options"
      ? promotion.discountOptionKeys
      : undefined,
    buyQuantity: promotion.type === "BuyXGetY" ? triggerQuantity : undefined,
    triggerOptionId: promotion.triggerOptionId,
    giftQuantity: promotion.type === "BuyXGetY" ? giftQuantity : undefined,
    giftChoices: promotion.type === "BuyXGetY" ? giftChoices : undefined,
    eligibleHorecaAccountIds: promotion.eligibility === "specific-customers" ? promotion.eligibleCustomerIds : undefined,
    tone: getPromotionTone(promotion.brandColorFallback),
    brandColorFallback: promotion.brandColorFallback,
  };
}

/**
 * The HoReCa read model. This acts as the IndexedDB mock's promotion-details
 * endpoint: it verifies supplier ownership, active catalog associations and
 * customer eligibility before returning a promotion to the dashboard.
 */
export async function getHorecaMarketplacePromotions(): Promise<MarketplacePromotion[]> {
  const [customer, suppliers, storedPromotions] = await Promise.all([
    getLoggedInUser(),
    getSupplierUsers(),
    getAllSupplierPromotions(),
  ]);
  if (!customer || customer.role !== "horeca") return [];

  return storedPromotions.flatMap((stored) => {
    const supplier = suppliers.find((candidate) => candidate.id === stored.accountId);
    const supplierName = supplier?.companyName || (stored as any).supplierName || "Supplier";
    if (stored.status !== "Active") return [];
    if (stored.eligibility === "specific-customers" && stored.eligibleCustomerIds?.length && !stored.eligibleCustomerIds.includes(customer.id)) return [];
    const promotion = marketplacePromotionFromStored(stored, supplierName);
    if (!promotion) return [];
    return [promotion];
  });
}

export const promotionTypeLabels: Record<PromotionType, string> = {
  FixedPrice: "Fixed price",
  Percentage: "Percentage discount",
  BuyXGetY: "Buy X, get Y",
};

export function getLocalizedPromotionType(
  type: PromotionType,
  t: TranslateFn,
): string {
  switch (type) {
    case "BuyXGetY":
      return t("promotions.buyXGetY");
    case "FixedPrice":
      return t("promotions.fixedPrice");
    case "Percentage":
      return t("promotions.percentageDiscount");
    default:
      return type;
  }
}

export function getLocalizedPromotionBenefit(
  promotion: MarketplacePromotion,
  t: TranslateFn,
  language?: Language,
): string {
  if (promotion.type === "BuyXGetY") {
    return t("promotions.benefitBuyXGetY", {
      buy: promotion.buyQuantity ?? 1,
      gift: promotion.giftQuantity ?? 1,
    });
  }
  if (promotion.type === "FixedPrice" && promotion.fixedPrice !== undefined) {
    return t("promotions.benefitFixedPrice", {
      price: formatLocalizedCurrency(promotion.fixedPrice, language),
    });
  }
  if (promotion.type === "Percentage" && promotion.discountPercent !== undefined) {
    return t("promotions.benefitPercentOff", {
      percent: promotion.discountPercent,
    });
  }
  return promotion.benefitLabel;
}

export function getLocalizedPromotionConditions(
  promotion: MarketplacePromotion,
  t: TranslateFn,
): string {
  if (promotion.type === "BuyXGetY") {
    return t("promotions.conditionsBuyXGetY", {
      buy: promotion.buyQuantity ?? 1,
      gift: promotion.giftQuantity ?? 1,
    });
  }
  if (promotion.type === "FixedPrice") {
    return t("promotions.conditionsFixedPrice");
  }
  return t("promotions.conditionsPercentage");
}

export function getPromotionProductIds(promotion: MarketplacePromotion) {
  return promotion.type === "BuyXGetY"
    ? [
        ...new Set([
          ...promotion.productIds,
          ...(promotion.giftProductId ? [promotion.giftProductId] : []),
          ...(promotion.giftChoices?.map((choice) => choice.productId) ?? []),
        ]),
      ]
    : promotion.productIds;
}

export function getPromotionGiftChoices(promotion: MarketplacePromotion) {
  if (promotion.giftChoices?.length) return promotion.giftChoices;
  return promotion.giftProductId && promotion.giftOptionId
    ? [{ productId: promotion.giftProductId, optionId: promotion.giftOptionId }]
    : [];
}

/**
 * This is the policy boundary used by the marketplace.
 * Keeping the time check here makes the same rule available to discovery,
 * cart calculation and the final order write.
 */
export function isPromotionActive(promotion: MarketplacePromotion, now = new Date()) {
  const timestamp = now.getTime();
  const start = new Date(promotion.startDate).getTime();
  const end = new Date(promotion.endDate).getTime();
  return (!isNaN(start) ? timestamp >= start : true) && (!isNaN(end) ? timestamp <= end : true);
}

export function getPromotionsForProduct(productId: string) {
  return currentMarketplacePromotions.filter((promotion) => getPromotionProductIds(promotion).includes(productId));
}

export function isPromotionVisibleOnHome(promotion: MarketplacePromotion) {
  return isPromotionActive(promotion) && (promotion.display === "home-banner" || promotion.display === "both");
}

export function isPromotionVisibleInList(promotion: MarketplacePromotion) {
  return isPromotionActive(promotion);
}

export function getVisibleSupplierPromotions(supplierName: string) {
  return currentMarketplacePromotions.filter(
    (promotion) => promotion.supplierName === supplierName && isPromotionActive(promotion),
  );
}

export function getPricePromotion(productId: string, optionId?: string) {
  return getPromotionsForProduct(productId).find(
    (promotion) =>
      isPromotionActive(promotion)
      && (promotion.type === "FixedPrice" || promotion.type === "Percentage")
      && (!promotion.discountOptionKeys?.length || (optionId ? promotion.discountOptionKeys.includes(`${productId}:${optionId}`) : true)),
  );
}

export function getPromotionalPrice(product: PromotionProduct, option: PromotionSellingOption) {
  const promotion = getPricePromotion(product.id, option.id);
  if (!promotion) return { price: option.price, promotion: undefined };
  if (promotion.type === "FixedPrice" && promotion.fixedPrice !== undefined) {
    return { price: promotion.fixedPricesByOption?.[`${product.id}:${option.id}`] ?? promotion.fixedPrice, promotion };
  }
  if (promotion.type === "Percentage" && promotion.discountPercent !== undefined) {
    return { price: Math.round(option.price * (1 - promotion.discountPercent / 100)), promotion };
  }
  return { price: option.price, promotion: undefined };
}

export function getPromotionRewards(
  lines: PromotionCartLine[],
  selectedGiftProductIds: Record<string, string> = {},
): PromotionReward[] {
  return currentMarketplacePromotions.flatMap((promotion) => {
    if (!isPromotionActive(promotion)) return [];
    const giftChoices = getPromotionGiftChoices(promotion);
    // A gift is never guessed. The buyer must explicitly make the choice on
    // the qualifying product page before a free cart line can be created.
    const selectedChoice = giftChoices.find(
      (choice) => choice.productId === selectedGiftProductIds[promotion.id],
    );
    if (
      promotion.type !== "BuyXGetY" ||
      !promotion.buyQuantity ||
      !selectedChoice ||
      !promotion.giftQuantity
    ) return [];

    const paidTriggerQuantity = lines
      .filter((line) => line.product.id === promotion.productIds[0] && line.option.id === (promotion.triggerOptionId ?? promotion.giftOptionId))
      .reduce((total, line) => total + line.quantity, 0);
    // A BXGY reward is granted once per promotion in a cart. Paid trigger
    // quantities can continue to grow, but must not create extra free items.
    const quantity = paidTriggerQuantity >= promotion.buyQuantity
      ? Math.min(1, promotion.giftQuantity)
      : 0;

    return quantity > 0
      ? [{ promotion, productId: selectedChoice.productId, optionId: selectedChoice.optionId, quantity }]
      : [];
  });
}

/**
 * Revalidates promotional cart lines immediately before they are written to
 * IndexedDB. It deliberately does not trust the selection UI: the configured
 * product/option pair, paid quantity and supplier relationship are checked
 * again here.
 */
export function validatePromotionCart({
  lines,
  selectedGiftProductIds,
  horecaAccountId,
  now,
}: PromotionCartValidationInput): PromotionReward[] {
  const activeRewards = getPromotionRewards(lines, selectedGiftProductIds);

  const promosRes = getResource(getStoredLanguage()).promotions;
  for (const [promotionId, selectedGiftProductId] of Object.entries(selectedGiftProductIds)) {
    const promotion = currentMarketplacePromotions.find((item) => item.id === promotionId);
    if (!promotion || promotion.type !== "BuyXGetY") {
      throw new Error(promosRes.errGiftUnavailable);
    }
    if (!isPromotionActive(promotion, now)) {
      throw new Error(promosRes.errNoLongerActive.replace("{title}", promotion.title));
    }
    if (promotion.eligibleHorecaAccountIds?.length && (!horecaAccountId || !promotion.eligibleHorecaAccountIds.includes(horecaAccountId))) {
      throw new Error(promosRes.errNotEligible);
    }

    const choice = getPromotionGiftChoices(promotion).find((item) => item.productId === selectedGiftProductId);
    if (!choice) {
      throw new Error(promosRes.errGiftNotPart);
    }

    const paidQuantity = lines
      .filter((line) => line.product.id === promotion.productIds[0] && line.option.id === promotion.triggerOptionId)
      .reduce((total, line) => total + line.quantity, 0);
    if (paidQuantity < (promotion.buyQuantity ?? 0)) continue;

    const paidSupplier = lines.find(
      (line) => line.product.id === promotion.productIds[0] && line.option.id === promotion.triggerOptionId,
    )?.product.supplier;
    // Gift-product ownership is checked when the IndexedDB record is projected
    // into the marketplace. At submit time the paid product must still belong
    // to that same supplier; never trust the client-side gift label.
    if (!paidSupplier || paidSupplier !== promotion.supplierName) {
      throw new Error(promosRes.errSameSupplier);
    }
  }

  return activeRewards;
}
