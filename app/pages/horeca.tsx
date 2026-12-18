import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { Gift, Minus, PackageOpen, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import {
  formatMarketplacePrice,
  getMarketplaceMinimumOrderLabel,
  getMarketplaceOptionLabel,
  getHorecaMarketplaceProducts,
  getMarketplaceSellingOptions,
  groupMarketplaceCartLinesBySupplier,
  marketplaceProducts,
  type MarketplaceCartLine,
  type MarketplaceProduct,
  type MarketplaceSellingOption,
} from "~/entities/product";
import {
  getHorecaMarketplacePromotions,
  getLocalizedPromotionType,
  getPromotionalPrice,
  getPromotionRewards,
  setMarketplacePromotions,
  validatePromotionCart,
  type MarketplacePromotion,
  type PromotionReward,
} from "~/entities/promotion";
import { horecaDashboardMenuLinks } from "~/shared/lib/dashboard-nav";
import DashboardLayout from "~/shared/ui/dashboard-layout";
import { useTranslation } from "~/shared/lib/i18n";
import {
  createOrder as createBackendOrder,
  createMultiSupplierOrder,
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  generateOrderNum,
  isGuid,
  ApiError,
} from "~/shared/api";
import {
  createOrderId,
  getApprovedActiveDeliveryAddressForOrder,
  getLoggedInUser,
  getSupplierUsers,
  saveOrders,
  PROMOTIONS_UPDATED_EVENT,
  type LoggedInUser,
  type StoredOrder,
} from "~/shared/lib/indexed-db";
import { broadcastOrderNotification } from "~/shared/lib/use-notification-center";

function CartButton({
  itemCount,
  onClick,
}: {
  itemCount: number;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex h-10 w-10 lg:h-12 lg:w-12 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-primary shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-[#fbd0dd] hover:bg-[#fff3f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-800 dark:bg-[#131b2a]"
      aria-label={
        itemCount > 0
          ? t("cart.openCartWithCount", { count: itemCount })
          : t("cart.openCart")
      }
    >
      <ShoppingCart className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      {itemCount > 0 ? (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-content shadow-[0_4px_10px_rgba(232,93,134,0.35)] tabular-nums">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      ) : null}
    </button>
  );
}

export default function HorecaPage() {
  const { t, language } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [isPreparingDashboard, setIsPreparingDashboard] = useState(true);
  const [authUser, setAuthUser] = useState<LoggedInUser | null>(null);
  const [cartLines, setCartLines] = useState<MarketplaceCartLine[]>([]);
  const [promotions, setPromotions] = useState<MarketplacePromotion[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<MarketplaceProduct[]>([]);
  const [promotionGiftProductIds, setPromotionGiftProductIds] = useState<Record<string, string>>({});
  const [dismissedPromotionGiftQuantities, setDismissedPromotionGiftQuantities] = useState<Record<string, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [earnedReward, setEarnedReward] = useState<PromotionReward | null>(null);
  const rewardSignature = useRef("");

  useEffect(() => {
    let isActive = true;

    async function initHoreca() {
      const existingUser = await getLoggedInUser();
      if (!isActive) return;
      if (!existingUser || existingUser.role !== "horeca") {
        navigate("/login", { replace: true });
        return;
      }
      const user = existingUser;

      const [nextPromotions, nextCatalogProducts] = await Promise.all([
        getHorecaMarketplacePromotions(),
        getHorecaMarketplaceProducts(),
      ]);
      if (!isActive) return;
      setMarketplacePromotions(nextPromotions);
      setPromotions(nextPromotions);
      setCatalogProducts(nextCatalogProducts);
      setAuthUser(user);
      setIsPreparingDashboard(false);

      try {
        const cartData = await getCart();
        if (cartData && Array.isArray(cartData.items) && cartData.items.length > 0 && isActive) {
          const loadedLines: MarketplaceCartLine[] = [];
          for (const item of cartData.items) {
            const prod = nextCatalogProducts.find(
              (p) => String(p.id) === String(item.productId),
            );
            if (prod && prod.sellingOptions && prod.sellingOptions.length > 0) {
              const option = prod.sellingOptions[0];
              loadedLines.push({
                product: prod,
                option,
                quantity: item.quantity,
              });
            }
          }
          if (loadedLines.length > 0 && isActive) {
            setCartLines(loadedLines);
          }
        }
      } catch (err) {
        console.error("Failed to load initial cart:", err);
      }
    }

    void initHoreca();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    function refreshPromotions() {
      void getHorecaMarketplacePromotions().then((nextPromotions) => {
        setMarketplacePromotions(nextPromotions);
        setPromotions(nextPromotions);
      });
    }
    window.addEventListener(PROMOTIONS_UPDATED_EVENT, refreshPromotions);
    return () => window.removeEventListener(PROMOTIONS_UPDATED_EVENT, refreshPromotions);
  }, []);

  const paidItemCount = cartLines.reduce((total, line) => total + line.quantity, 0);
  const earnedPromotionRewards = useMemo(
    () => getPromotionRewards(cartLines, promotionGiftProductIds),
    [cartLines, promotionGiftProductIds],
  );
  const promotionRewards = useMemo(
    () => earnedPromotionRewards.flatMap((reward) => {
      const quantity = reward.quantity - (dismissedPromotionGiftQuantities[reward.promotion.id] ?? 0);
      return quantity > 0 ? [{ ...reward, quantity }] : [];
    }),
    [dismissedPromotionGiftQuantities, earnedPromotionRewards],
  );
  const giftItemCount = promotionRewards.reduce((total, reward) => total + reward.quantity, 0);
  const itemCount = paidItemCount + giftItemCount;
  const cartSupplierGroups = useMemo(
    () => groupMarketplaceCartLinesBySupplier(cartLines),
    [cartLines],
  );
  const cartTotal = cartLines.reduce(
    (total, line) =>
      total + getPromotionalPrice(line.product, line.option).price * line.quantity,
    0,
  );

  useEffect(() => {
    const nextSignature = promotionRewards.map((reward) => `${reward.promotion.id}:${reward.quantity}`).join(",");
    if (nextSignature && nextSignature !== rewardSignature.current) setEarnedReward(promotionRewards[0]);
    rewardSignature.current = nextSignature;
  }, [promotionRewards]);

  function setCartLineQuantity(
    product: MarketplaceProduct,
    option: MarketplaceSellingOption,
    quantity: number,
  ) {
    const nextQuantity =
      quantity <= 0 ? 0 : Math.max(option.minimumOrderQuantity, quantity);

    const numericProductId = parseInt(String(product.id).replace(/\D/g, ""), 10);
    if (!numericProductId || isNaN(numericProductId)) return;

    const isExisting = cartLines.some(
      (line) => line.product.id === product.id && line.option.id === option.id,
    );

    if (nextQuantity === 0) {
      removeFromCart(numericProductId).catch((err) => {
        console.error("Failed to remove from cart:", err);
      });
    } else if (isExisting) {
      updateCartQuantity(numericProductId, nextQuantity).catch((err) => {
        console.error("Failed to update cart quantity:", err);
      });
    } else {
      addToCart(numericProductId, nextQuantity).catch((err) => {
        console.error("Failed to add to cart:", err);
      });
    }

    setCartLines((currentLines) => {
      const existingLine = currentLines.find(
        (line) => line.product.id === product.id && line.option.id === option.id,
      );

      if (!existingLine && nextQuantity === 0) return currentLines;
      if (!existingLine) return [...currentLines, { product, option, quantity: nextQuantity }];
      if (nextQuantity === 0) {
        return currentLines.filter(
          (line) => !(line.product.id === product.id && line.option.id === option.id),
        );
      }
      return currentLines.map((line) =>
        line.product.id === product.id && line.option.id === option.id
          ? { ...line, quantity: nextQuantity }
          : line,
      );
    });
  }

  function setPromotionGiftProductId(promotionId: string, productId: string) {
    setPromotionGiftProductIds((current) => ({ ...current, [promotionId]: productId }));
    setDismissedPromotionGiftQuantities(({ [promotionId]: _dismissedQuantity, ...current }) => current);
  }

  function removePromotionGift(promotionId: string, quantity: number) {
    setDismissedPromotionGiftQuantities((current) => ({
      ...current,
      [promotionId]: (current[promotionId] ?? 0) + quantity,
    }));
    setEarnedReward((current) => current?.promotion.id === promotionId ? null : current);
  }

  async function completeOrder(deliveryAddressId: string) {
    const customer = await getLoggedInUser();
    if (!customer || customer.role !== "horeca") {
      throw new Error(t("orders.signInAsHorecaToOrder"));
    }
    const firstSupplierId = cartLines[0]?.product.supplierId;
    const deliveryAddressSnapshot = await getApprovedActiveDeliveryAddressForOrder(deliveryAddressId, firstSupplierId);

    const selectedRewards = Object.fromEntries(
      promotionRewards.map((reward) => [reward.promotion.id, reward.productId]),
    );
    const validatedRewards = validatePromotionCart({
      lines: cartLines,
      selectedGiftProductIds: selectedRewards,
      horecaAccountId: customer.id,
    });
    const suppliers = await getSupplierUsers();
    const placedAt = new Date();
    const deliveryDate = new Date(placedAt);
    deliveryDate.setDate(deliveryDate.getDate() + 2);
    const orders = groupMarketplaceCartLinesBySupplier(cartLines).map((group): StoredOrder => {
      const supplierAccountId = group.lines[0]?.product.supplierId;
      const supplier = suppliers.find((candidate) => candidate.id === supplierAccountId);
      if (!supplierAccountId || !supplier) {
        throw new Error(t("orders.couldNotIdentifySupplier", { supplier: group.supplier }));
      }

      const orderNum = generateOrderNum(placedAt);
      return {
        id: createOrderId(),
        orderNum,
        orderNumber: orderNum,
        horecaAccountId: customer.id,
        horecaName: customer.companyName,
        horecaContactName: customer.displayName,
        horecaEmail: customer.email,
        horecaPhone: deliveryAddressSnapshot.contactPhone,
        horecaAddress: deliveryAddressSnapshot.fullAddress,
        supplierAccountId,
        supplierId: supplierAccountId,
        supplierName: supplier.companyName,
        supplierContactName: supplier.displayName,
        supplierEmail: supplier.email,
        supplierPhone: "—",
        supplierAddress: supplier.address,
        placedAt: placedAt.toISOString(),
        offerReceivedAt: null,
        deliveryDate: deliveryDate.toISOString().slice(0, 10),
        deliveryAddress: deliveryAddressSnapshot.fullAddress,
        deliveryAddressSnapshot,
        status: "New",
        lines: [
          ...group.lines.map((line) => ({
            id: `${line.product.id}-${line.option.id}`,
            productId: line.product.id,
            sellingOptionId: line.option.id,
            name: line.product.title,
            image: line.product.image,
            unit: getMarketplaceOptionLabel(line.option),
            minimumOrderQuantity: line.option.minimumOrderQuantity,
            requestedQuantity: line.quantity,
            requestedPrice: getPromotionalPrice(line.product, line.option).price,
            offeredQuantity: line.quantity,
            offeredPrice: getPromotionalPrice(line.product, line.option).price,
            comment: "",
          })),
          ...validatedRewards.flatMap((reward) => {
            const giftProduct = catalogProducts.find((product) => product.id === reward.productId)
              ?? marketplaceProducts.find((product) => product.id === reward.productId);
            const giftOption = giftProduct
              ? getMarketplaceSellingOptions(giftProduct).find((option) => option.id === reward.optionId)
              : undefined;
            if (!giftProduct || !giftOption || giftProduct.supplier !== group.supplier) return [];
            return [{
              id: `promotion-${reward.promotion.id}-${giftProduct.id}-${giftOption.id}`,
              productId: giftProduct.id,
              sellingOptionId: giftOption.id,
              name: giftProduct.title,
              image: giftProduct.image,
              unit: getMarketplaceOptionLabel(giftOption),
              minimumOrderQuantity: 1,
              requestedQuantity: reward.quantity,
              requestedPrice: 0,
              offeredQuantity: reward.quantity,
              offeredPrice: 0,
              comment: "",
              promotionId: reward.promotion.id,
              promotionTitle: reward.promotion.title,
              isPromotionGift: true,
            }];
          }),
        ],
        history: [{
          id: "created",
          actor: "restaurant",
          label: `Order sent to ${supplier.companyName}`,
          date: placedAt.toISOString(),
        }],
      };
    });

    try {
      const deliveryTag = deliveryAddressSnapshot.fullAddress
        ? `[Delivery: ${deliveryAddressSnapshot.fullAddress}${deliveryAddressSnapshot.contactPerson ? ` | Contact: ${deliveryAddressSnapshot.contactPerson}` : ""}${deliveryAddressSnapshot.contactPhone ? ` | Phone: ${deliveryAddressSnapshot.contactPhone}` : ""}${deliveryAddressSnapshot.lat && deliveryAddressSnapshot.lon ? ` | Geo: ${deliveryAddressSnapshot.lat},${deliveryAddressSnapshot.lon}` : ""}] `
        : "";

      if (orders.length === 1) {
        const o = orders[0];
        const res = await createBackendOrder({
          suplierId: o.supplierId,
          supplierId: o.supplierId,
          deliveryAddressId: o.deliveryAddressSnapshot?.addressId,
          description: `${deliveryTag}${o.lines.map((l) => `${l.name} x${l.requestedQuantity}`).join(", ")}`,
          products: o.lines.map((l) => ({
            productId: parseInt(String(l.productId).replace(/\D/g, ""), 10) || 1,
            count: l.requestedQuantity,
          })),
        });
        if (res?.orderId || res?.id) {
          o.id = res.orderId || res.id;
          if ((res as any).orderNum || (res as any).OrderNum) {
            o.orderNum = (res as any).orderNum || (res as any).OrderNum;
            o.orderNumber = o.orderNum;
          }
        }
      } else if (orders.length > 1) {
        const createdOrders = await createMultiSupplierOrder({
          deliveryAddressId: deliveryAddressSnapshot.addressId,
          description: `${deliveryTag}Multi-supplier order`,
          supplierOrders: orders.map((o) => ({
            supplierId: o.supplierId,
            description: `${deliveryTag}${o.lines.map((l) => `${l.name} x${l.requestedQuantity}`).join(", ")}`,
            products: o.lines.map((l) => ({
              productId: parseInt(String(l.productId).replace(/\D/g, ""), 10) || 1,
              count: l.requestedQuantity,
            })),
          })),
        });
        if (Array.isArray(createdOrders)) {
          createdOrders.forEach((created: any, idx) => {
            if (orders[idx] && (created.orderId || created.id)) {
              orders[idx].id = created.orderId || created.id;
              if (created.orderNum || created.OrderNum) {
                orders[idx].orderNum = created.orderNum || created.OrderNum;
                orders[idx].orderNumber = orders[idx].orderNum;
              }
            }
          });
        }
      }
    } catch (backendError) {
      if (backendError instanceof ApiError && (backendError.status === 400 || backendError.status === 401 || backendError.status === 403)) {
        throw backendError;
      }
    }

    await saveOrders(orders);

    orders.forEach((o) => {
      const displayOrderNum = o.orderNum || o.orderNumber || (!isGuid(o.id) ? o.id : generateOrderNum());
      o.orderNum = o.orderNum || displayOrderNum;
      o.orderNumber = o.orderNumber || displayOrderNum;

      broadcastOrderNotification({
        orderId: o.id,
        orderNum: displayOrderNum,
        title: t("notifications.newOrderFromRestaurantTitle", "Новый заказ от клиента"),
        message: t("notifications.newOrderFromRestaurantDesc", {
          companyName: customer.companyName,
          orderNum: displayOrderNum,
        }),
        status: 1,
        targetRole: "supplier",
        deepLink: `/supplier/orders/${o.id}`,
      });
    });

    clearCart().catch(() => {});
    setCartLines([]);
    setPromotionGiftProductIds({});
    setDismissedPromotionGiftQuantities({});
    setEarnedReward(null);
    rewardSignature.current = "";
    setIsCartOpen(false);
  }

  const cartButton = (
    <CartButton
      itemCount={itemCount}
      onClick={() => setIsCartOpen(true)}
    />
  );

  if (isPreparingDashboard) {
    return null;
  }

  return (
    <>
      <DashboardLayout
        accountType="horeca"
        menuLinks={horecaDashboardMenuLinks}
        userName={authUser?.displayName ?? ""}
        companyName={authUser?.companyName ?? ""}
        logoutHref="/logout"
        desktopHeaderAction={cartButton}
        mobileHeaderAction={cartButton}
      >
        <Outlet
          context={{
            cartLines,
            setCartLineQuantity,
            promotions,
            catalogProducts,
            promotionRewards,
            promotionGiftProductIds,
            setPromotionGiftProductId,
            removePromotionGift,
            completeOrder,
          }}
        />
      </DashboardLayout>

      {itemCount > 0 && location.pathname !== "/horeca/cart" && !isCartOpen ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 lg:bottom-6 lg:pl-24">
          <div className="pointer-events-auto flex w-full max-w-lg items-center justify-between gap-4 rounded-full border border-white/10 bg-[#1d2230]/95 py-2.5 pl-3 pr-2.5 text-white shadow-[0_18px_40px_rgba(15,23,42,0.28)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-content tabular-nums">
                {itemCount}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-medium text-white/70">
                  {cartSupplierGroups.length}{" "}
                  {t("nav.suppliers")} · {itemCount} {t("cart.items", "items")}
                </span>
                <span className="block truncate text-sm font-bold text-white tabular-nums">
                  {formatMarketplacePrice(cartTotal, language)}
                </span>
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="hidden min-h-9 items-center justify-center rounded-full border border-white/15 bg-white/10 px-4 py-2 text-center text-xs font-semibold text-white transition hover:bg-white/15 sm:inline-flex"
              >
                {t("cart.yourOrder", "Preview")}
              </button>
              <Link
                to="/horeca/cart"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2 text-center text-xs font-bold text-primary-content shadow-[0_6px_16px_rgba(232,93,134,0.35)] transition hover:brightness-105"
              >
                <span>{t("cart.checkout", "Checkout")}</span>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <Dialog open={isCartOpen} onClose={setIsCartOpen} className="relative z-50">
        <DialogBackdrop className="fixed inset-0 bg-[#212633]/35 backdrop-blur-[2px] transition duration-200 data-closed:opacity-0" />
        <div className="fixed inset-0 flex justify-end">
          <DialogPanel className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)] transition duration-300 data-closed:translate-x-full">
            <div className="flex items-center justify-between border-b border-[#eef0f5] bg-white px-6 py-5">
              <div>
                <DialogTitle className="text-lg font-bold tracking-tight text-[#22252e]">
                  {t("cart.yourOrder", "Your order")}
                </DialogTitle>
                <p className="mt-0.5 text-[13px] text-[#5e6270]">
                  {itemCount === 0
                    ? t("cart.cartWaitingIngredients", "Your cart is waiting for ingredients.")
                    : `${itemCount} ${t("cart.items", "items")} ${t("cart.readyToReview", "ready to review")}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] transition hover:bg-[#f7f8fa] hover:text-[#22252e]"
                aria-label={t("cart.closeCart", "Close cart")}
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {cartLines.length > 0 ? (
              <div className="flex-1 overflow-y-auto px-6 py-5">
                <div className="space-y-6">
                  {cartSupplierGroups.map(({ supplier, lines, itemCount }) => {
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
                      <section key={supplier} aria-label={t("common.productsOf", { name: supplier })}>
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#22252e]">
                            {supplier}
                          </h3>
                          <span className="text-xs font-medium text-[#5e6270]">
                            {itemCount} {t("cart.items", "items")}
                          </span>
                        </div>
                        <ul className="space-y-3.5">
                          {lines.map(({ product, option, quantity }) => {
                            const { price: unitPrice, promotion: pricePromotion } = getPromotionalPrice(product, option);
                            return (
                              <li key={`${product.id}-${option.id}`} className="flex gap-3">
                                {product.image ? (
                                  <img
                                    src={product.image}
                                    alt=""
                                    className="h-14 w-14 shrink-0 rounded-[12px] bg-[#f7f8fa] object-contain p-1 ring-1 ring-[#eef0f5]"
                                  />
                                ) : (
                                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#f7f8fa] text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
                                    <PackageOpen className="h-5 w-5" aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-[#22252e]">{product.title}</p>
                                  <p className="mt-0.5 text-xs text-[#5e6270]">
                                    {getMarketplaceOptionLabel(option, t)} · {formatMarketplacePrice(unitPrice, language)} · {getMarketplaceMinimumOrderLabel(option, t)}
                                  </p>
                                  {pricePromotion ? (
                                    <p className="mt-1 text-xs font-bold text-[#b83259]">
                                      {getLocalizedPromotionType(pricePromotion.type, t)} ·{" "}
                                      <span className="line-through tabular-nums">{formatMarketplacePrice(option.price, language)}</span>
                                    </p>
                                  ) : null}
                                  <div className="mt-2.5 flex items-center justify-between gap-2">
                                    <div className="inline-flex h-8 items-center rounded-full border border-[#e6e8ee] bg-white px-1">
                                      <button
                                        type="button"
                                        onClick={() => setCartLineQuantity(product, option, quantity - 1)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-primary transition hover:bg-[#fff3f6]"
                                        aria-label={`${t("common.decreaseQuantity")}: ${product.title}`}
                                      >
                                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                      <span className="w-7 text-center text-xs font-bold text-[#22252e] tabular-nums">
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
                                    <div className="flex items-center gap-2">
                                      <span className="text-right">
                                        <span className="block text-sm font-bold text-[#22252e] tabular-nums">
                                          {formatMarketplacePrice(unitPrice * quantity, language)}
                                        </span>
                                        {pricePromotion ? (
                                          <span className="block text-xs text-[#8a8f9e] line-through tabular-nums">
                                            {formatMarketplacePrice(option.price * quantity, language)}
                                          </span>
                                        ) : null}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setCartLineQuantity(product, option, 0)}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8a8f9e] transition hover:bg-[#fef2f2] hover:text-[#dc2626]"
                                        aria-label={t("common.removeItem", { name: product.title })}
                                      >
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    </div>
                                  </div>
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
                                className="flex gap-3 rounded-[18px] border border-[#fbd0dd] bg-[#fff3f6]/70 p-3"
                              >
                                {giftProduct.image ? (
                                  <img
                                    src={giftProduct.image}
                                    alt=""
                                    className="h-14 w-14 shrink-0 rounded-[12px] object-cover ring-1 ring-[#fbd0dd]"
                                  />
                                ) : (
                                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#fde4eb] text-[#b83259]">
                                    <Gift className="h-5 w-5" aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-[#22252e]">{giftProduct.title}</p>
                                      <p className="mt-0.5 text-xs text-[#5e6270]">
                                        {getMarketplaceOptionLabel(giftOption, t)} · {reward.quantity} {t("cart.items", "items")}
                                      </p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-0.5 text-[11px] font-bold text-[#15803d]">
                                      {t("common.free", "Free")}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-xs font-semibold text-[#b83259]">{reward.promotion.title}</p>
                                  <div className="mt-2 flex items-center justify-between gap-2">
                                    <p className="text-xs font-bold text-[#15803d]">{t("cart.freeReward", "Free / promotion reward")}</p>
                                    <button
                                      type="button"
                                      onClick={() => removePromotionGift(reward.promotion.id, reward.quantity)}
                                      className="inline-flex items-center gap-1 rounded-full border border-[#fbd0dd] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#b83259] transition hover:bg-[#fff3f6]"
                                      aria-label={t("common.removeItem", { name: giftProduct.title })}
                                    >
                                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                                      {t("cart.removeReward", "Remove reward")}
                                    </button>
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        <div className="mt-3.5 flex justify-between border-t border-[#eef0f5] pt-3 text-xs text-[#5e6270]">
                          <span>{supplier}</span>
                          <span className="font-bold text-[#22252e] tabular-nums">{formatMarketplacePrice(supplierTotal, language)}</span>
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-[#fff3f6] text-primary">
                  <PackageOpen className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[15px] font-bold text-[#22252e]">{t("cart.nothingInCart", "Nothing in your cart")}</p>
                <p className="mt-1 text-sm leading-6 text-[#5e6270]">
                  {t("cart.addProductsPrompt", "Add products from the marketplace when you're ready.")}
                </p>
              </div>
            )}

            <div className="border-t border-[#eef0f5] bg-white px-6 py-5">
              <div className="mb-4 flex items-center justify-between text-sm text-[#5e6270]">
                <span>
                  {t("cart.productsTotal", "Products total")} {giftItemCount > 0 ? `· ${giftItemCount} ${t("common.free", "free")}` : ""}
                </span>
                <span className="text-lg font-extrabold text-[#22252e] tabular-nums">
                  {formatMarketplacePrice(cartTotal, language)}
                </span>
              </div>
              <Link
                to="/horeca/cart"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95"
              >
                {t("cart.reviewAndCompleteOrder", "Review and complete order")}
              </Link>
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      <Dialog open={Boolean(earnedReward)} onClose={() => setEarnedReward(null)} className="relative z-[60]">
        <DialogBackdrop className="fixed inset-0 bg-[#212633]/40 backdrop-blur-[2px]" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-sm rounded-[28px] border border-[#e6e8ee] bg-white p-7 text-center shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-[#fff3f6] text-primary">
              <Gift className="h-7 w-7" aria-hidden="true" />
            </span>
            <DialogTitle className="mt-4 text-xl font-bold text-[#22252e]">
              {t("cart.freeGiftAdded", "Free gift added")}
            </DialogTitle>
            <p className="mt-2 text-sm leading-6 text-[#5e6270]">
              {earnedReward
                ? t("promotions.rewardBannerText", {
                    quantity: earnedReward.quantity,
                    unit: earnedReward.quantity === 1 ? t("common.unit") : t("common.units"),
                    title: earnedReward.promotion.title,
                  })
                : ""}
            </p>
            <button
              type="button"
              onClick={() => setEarnedReward(null)}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95"
            >
              {t("cart.continueShopping", "Continue shopping")}
            </button>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
