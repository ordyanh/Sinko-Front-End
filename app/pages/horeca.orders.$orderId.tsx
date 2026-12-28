import {
  ArrowLeft,
  CalendarDays,
  CheckCheck,
  CircleCheck,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Gift,
  Info,
  LoaderCircle,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  acceptOffer as backendAcceptOffer,
  rejectOffer as backendRejectOffer,
  cancelOrder as backendCancelOrder,
  approveOrder as backendApproveOrder,
  repeatOrder as backendRepeatOrder,
  exportOrderForSoftware,
  triggerBrowserFileDownload,
} from "~/shared/api/orders";
import { broadcastOrderNotification } from "~/shared/lib/use-notification-center";
import { getCurrentUserEmployeeRole } from "~/shared/lib/auth-token";
import {
  getLocalizedOrderEventLabel,
  getLocalizedOrderStatus,
  useTranslation,
  type Language,
  type TranslateFn,
} from "~/shared/lib/i18n";
import {
  formatAmd,
  formatAmdDelta,
  formatOrderDate,
  formatOrderDateTime,
  fulfilmentSteps,
  getOfferedTotal,
  getOfferTone,
  getRequestedTotal,
  getShortLineCount,
  offerToneClasses,
  horecaOrderStatusClasses,
  isOfferEditable,
  type HorecaOrder,
  type HorecaOrderLine,
  type HorecaOrderStatus,
} from "~/entities/horeca";
import {
  getLoggedInUser,
  getOrderForHoreca,
  saveOrder,
  getDeliveryAddressesForCurrentHoreca,
  updateCurrentUserSoftWareName,
  type StoredOrder,
} from "~/shared/lib/indexed-db";
import {
  getCompanyInfo,
  getMarketplaceSupplierById,
  getMarketplaceSuppliers,
  isGuid,
  normalizeSoftWareName,
  type SoftWareName,
} from "~/shared/api";
import { DashboardPageContent, DashboardPageHeader } from "~/shared/ui";
import { Input } from "~/shared/ui/form";
import { useToast } from "~/shared/ui/toast";

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e6270]">
      {children}
    </p>
  );
}

function DeltaText({
  delta,
  shortLineCount,
  language,
  className = "",
}: {
  delta: number;
  shortLineCount: number;
  language: Language;
  className?: string;
}) {
  if (delta === 0) return null;

  return (
    <span
      className={`font-medium tabular-nums ${offerToneClasses[getOfferTone(delta, shortLineCount)]} ${className}`}
    >
      {formatAmdDelta(delta, language)}
    </span>
  );
}

function StatusBanner({
  order,
  isEditing,
  t,
  language,
}: {
  order: HorecaOrder;
  isEditing: boolean;
  t: TranslateFn;
  language: Language;
}) {
  const supplierNote = [...order.history]
    .reverse()
    .find((event) => event.actor === "supplier")?.note;

  if (isOfferEditable(order.status)) {
    return (
      <div className="mt-6 flex items-start gap-3 rounded-[20px] border border-[#fde68a] bg-[#fffbeb] px-5 py-4 text-[#92400e]">
        <Info className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#b45309]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-[#92400e]">
            {isEditing
              ? t("orders.sendingChangesBack")
              : t("orders.offerReceived", {
                  date: order.offerReceivedAt
                    ? formatOrderDateTime(order.offerReceivedAt, language)
                    : "",
                })}
          </p>
          <p className="mt-1 text-sm text-[#b45309]/90">
            {isEditing
              ? t("orders.adjustQuantitiesSubtitle")
              : t("orders.acceptToMoveOrderSubtitle")}
          </p>
          {supplierNote && !isEditing ? (
            <p className="mt-3 border-l-2 border-[#f59e0b]/60 pl-3 text-sm italic text-[#78350f]">
              “{supplierNote}” — {order.supplierContactName}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  const formattedDeliveryDate = formatOrderDate(order.deliveryDate, language);
  const message: Partial<Record<HorecaOrderStatus, string>> = {
    New: t("orders.orderNewNotice", { supplier: order.supplierName }),
    Rejected: t("orders.orderRejectedNotice", { supplier: order.supplierName }),
    Confirmed: t("orders.orderConfirmedNotice", { supplier: order.supplierName }),
    Preparing: t("orders.orderPreparingNotice", {
      supplier: order.supplierName,
      date: formattedDeliveryDate,
    }),
    Shipped: t("orders.orderShippedNotice", { date: formattedDeliveryDate }),
    Delivered: t("orders.orderDeliveredNotice", { date: formattedDeliveryDate }),
    Cancelled: t("orders.orderCancelledNotice"),
  };

  return (
    <div className="mt-6 rounded-[20px] border border-[#e6e8ee] bg-white px-5 py-4 text-sm text-[#5e6270] shadow-[0_6px_18px_rgba(15,23,42,0.04)]">
      {message[order.status]}
    </div>
  );
}

function FulfilmentProgress({
  status,
  deliveryDate,
  supplierName,
  t,
  language,
}: {
  status: HorecaOrderStatus;
  deliveryDate: string;
  supplierName: string;
  t: TranslateFn;
  language: Language;
}) {
  if (status === "Cancelled") return null;

  const currentStep = fulfilmentSteps.indexOf(
    status as (typeof fulfilmentSteps)[number],
  );
  const formattedDeliveryDate = formatOrderDate(deliveryDate, language);

  const subtitle =
    status === "Waiting for restaurant confirmation"
      ? t("orders.acceptToMoveOrderSubtitle")
      : status === "New"
        ? t("orders.orderNewNotice", { supplier: supplierName })
        : status === "Rejected"
          ? t("orders.orderRejectedNotice", { supplier: supplierName })
          : status === "Delivered"
            ? t("orders.orderDeliveredNotice", { date: formattedDeliveryDate })
            : status === "Shipped"
              ? t("orders.orderShippedNotice", { date: formattedDeliveryDate })
              : status === "Preparing"
                ? t("orders.orderPreparingNotice", {
                    supplier: supplierName,
                    date: formattedDeliveryDate,
                  })
                : t("orders.orderConfirmedNotice", { supplier: supplierName });

  return (
    <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
      <SectionLabel>{t("orders.deliveryProgress")}</SectionLabel>
      <p className="mt-1.5 text-sm text-[#5e6270]">{subtitle}</p>
      <ol className="mt-5 grid grid-cols-4 gap-2" aria-label={t("orders.deliveryProgress")}>
        {fulfilmentSteps.map((step, index) => {
          const isComplete = currentStep >= 0 && index <= currentStep;

          return (
            <li key={step} className="min-w-0">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  isComplete ? "bg-primary" : "bg-[#e6e8ee]"
                }`}
              />
              <p
                className={`mt-2.5 truncate text-xs font-semibold ${
                  isComplete ? "text-[#22252e]" : "text-[#8a8f9e]"
                }`}
              >
                {getLocalizedOrderStatus(step, t, "horeca")}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function HorecaOrderDetailsPage() {
  const { t, language } = useTranslation();
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const employeeRole = getCurrentUserEmployeeRole();
  const isPurchasingEmployee = employeeRole === "PurchasingEmployee";
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [softWareName, setSoftWareName] = useState<SoftWareName | null>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(true);

  const [status, setStatus] = useState<HorecaOrderStatus>("New");
  const [lines, setLines] = useState<HorecaOrderLine[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [messageToSupplier, setMessageToSupplier] = useState("");

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      if (!user || user.role !== "horeca" || !orderId) return;
      const initialSw = normalizeSoftWareName(user.softWareName);
      if (isCurrent && initialSw) {
        setSoftWareName(initialSw);
      }

      const [storedOrderResult, companyInfoResult] = await Promise.allSettled([
        getOrderForHoreca(user.id, orderId),
        getCompanyInfo(),
      ]);

      if (isCurrent && companyInfoResult.status === "fulfilled" && companyInfoResult.value) {
        const syncedSw = normalizeSoftWareName(
          companyInfoResult.value.softWareName ?? companyInfoResult.value.SoftWareName,
        );
        setSoftWareName(syncedSw);
        void updateCurrentUserSoftWareName(syncedSw);
      }

      let storedOrder =
        storedOrderResult.status === "fulfilled" ? storedOrderResult.value : null;
      if (!isCurrent || !storedOrder) return;

      const missingSupplierContacts =
        !storedOrder.supplierPhone ||
        storedOrder.supplierPhone === "—" ||
        !storedOrder.supplierEmail ||
        !storedOrder.supplierAddress;

      if (missingSupplierContacts) {
        try {
          const suppId = storedOrder.supplierId || storedOrder.supplierAccountId;
          let suppInfo: any = null;
          if (suppId && suppId !== "supplier-default") {
            suppInfo = await getMarketplaceSupplierById(suppId);
          }
          if (!suppInfo?.phoneNumber && !suppInfo?.phone) {
            const allSuppliers = await getMarketplaceSuppliers();
            suppInfo = (allSuppliers || []).find(
              (s: any) =>
                (suppId && String(s.id).toLowerCase() === String(suppId).toLowerCase()) ||
                (s.companyName && String(s.companyName).toLowerCase() === String(storedOrder?.supplierName || "").toLowerCase()),
            );
          }

          const rawSupp = suppInfo?.supplier || suppInfo;
          if (rawSupp) {
            storedOrder = {
              ...storedOrder,
              supplierPhone: storedOrder.supplierPhone && storedOrder.supplierPhone !== "—" ? storedOrder.supplierPhone : (rawSupp.phoneNumber || rawSupp.phone || ""),
              supplierEmail: storedOrder.supplierEmail || rawSupp.email || "",
              supplierAddress: storedOrder.supplierAddress || rawSupp.address || rawSupp.jurAddress || rawSupp.serviceArea || "",
              supplierContactName:
                storedOrder.supplierContactName && storedOrder.supplierContactName !== storedOrder.supplierName
                  ? storedOrder.supplierContactName
                  : (rawSupp.contactName && rawSupp.contactName !== storedOrder.supplierName ? rawSupp.contactName : ""),
            };
          }
        } catch {
          // ignore
        }
      }

      if (!storedOrder.deliveryAddress || storedOrder.deliveryAddress === "[No Address]") {
        try {
          const addresses = await getDeliveryAddressesForCurrentHoreca();
          const activeAddr = addresses.find((a) => a.active) || addresses[0];
          if (activeAddr) {
            storedOrder = {
              ...storedOrder,
              deliveryAddress: activeAddr.fullAddress,
              deliveryAddressSnapshot: {
                addressId: activeAddr.id,
                fullAddress: activeAddr.fullAddress,
                contactPerson: activeAddr.contactPerson || storedOrder.horecaContactName,
                contactPhone: activeAddr.contactPhone || storedOrder.horecaPhone,
              },
            };
          }
        } catch {
          // ignore
        }
      }

      setOrder(storedOrder);
      setStatus(storedOrder.status);
      setLines(storedOrder.lines);
    })().finally(() => {
      if (isCurrent) setIsLoadingOrder(false);
    });

    return () => {
      isCurrent = false;
    };
  }, [orderId]);

  if (isLoadingOrder) {
    return (
      <DashboardPageContent>
        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-10 text-center text-sm font-medium text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          {t("orders.loadingOrders")}
        </section>
      </DashboardPageContent>
    );
  }

  if (!order) {
    return (
      <DashboardPageContent>
        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-10 text-center shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
          <h1 className="text-lg font-bold text-[#22252e]">{t("orders.orderUnavailable")}</h1>
          <p className="mt-2 text-sm text-[#5e6270]">{t("orders.orderUnavailableDesc")}</p>
          <Link
            to="/horeca/orders"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-content transition hover:brightness-95"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("orders.backToOrders")}
          </Link>
        </section>
      </DashboardPageContent>
    );
  }

  const activeOrder = order;
  const canRespond = isOfferEditable(status);
  const hasOffer = order.offerReceivedAt !== null;
  const requestedTotal = getRequestedTotal(lines);
  const offeredTotal = getOfferedTotal(lines);
  const totalDelta = offeredTotal - requestedTotal;
  const shortLineCount = getShortLineCount(lines);
  const history = order.history;
  const deliveryAddress = order.deliveryAddressSnapshot ?? {
    addressId: "legacy-address",
    fullAddress: order.deliveryAddress,
    contactPerson: order.horecaContactName,
    contactPhone: order.horecaPhone,
  };

  function updateLine(
    lineId: string,
    field: "offeredQuantity" | "offeredPrice" | "comment",
    value: string,
  ) {
    setLines((currentLines) =>
      currentLines.map((line) => {
        if (line.id !== lineId) return line;
        if (field === "comment") return { ...line, comment: value };
        return { ...line, [field]: Math.max(0, Number(value) || 0) };
      }),
    );
  }

  async function handleAcceptOffer() {
    setIsActionLoading(true);
    try {
      await backendAcceptOffer(activeOrder.id);
      const nextOrder = {
        ...activeOrder,
        status: "Confirmed" as const,
        history: [
          ...activeOrder.history,
          {
            id: `restaurant-confirmed-${Date.now()}`,
            actor: "restaurant" as const,
            label: "Offer accepted",
            date: new Date().toISOString(),
          },
        ],
      };
      setOrder(nextOrder);
      setStatus(nextOrder.status);
      setIsEditing(false);
      await saveOrder(nextOrder).catch(() => {});

      const displayOrderNum = activeOrder.orderNumber || activeOrder.orderNum || (!isGuid(activeOrder.id) ? activeOrder.id : "");
      broadcastOrderNotification({
        orderId: activeOrder.id,
        orderNum: displayOrderNum || undefined,
        title: t("notifications.restaurantOfferAcceptedTitle", "Предложение принято клиентом"),
        message: t("notifications.restaurantOfferAcceptedDesc", { orderNum: displayOrderNum }),
        status: 3,
        targetRole: "supplier",
        deepLink: `/supplier/orders/${activeOrder.id}`,
      });

      showToast({
        title: t("orders.offerAcceptedTitle"),
        description: t("orders.offerAcceptedDesc", {
          supplier: activeOrder.supplierName,
          orderNum: activeOrder.orderNumber || activeOrder.orderNum || activeOrder.id,
        }),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("orders.couldNotAcceptOffer"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsActionLoading(false);
    }
  }

  function cancelEditing() {
    setLines(activeOrder.lines);
    setMessageToSupplier("");
    setIsEditing(false);
  }

  async function handleSendChanges() {
    setIsActionLoading(true);
    try {
      await backendRejectOffer(activeOrder.id);
      const nextOrder = {
        ...activeOrder,
        status: "Rejected" as const,
        lines,
        history: [
          ...activeOrder.history,
          {
            id: `restaurant-changes-${Date.now()}`,
            actor: "restaurant" as const,
            label: "Changes sent back",
            date: new Date().toISOString(),
            note: messageToSupplier || undefined,
          },
        ],
      };
      setOrder(nextOrder);
      setStatus(nextOrder.status);
      setIsEditing(false);
      await saveOrder(nextOrder).catch(() => {});

      const displayOrderNum = activeOrder.orderNumber || activeOrder.orderNum || (!isGuid(activeOrder.id) ? activeOrder.id : "");
      broadcastOrderNotification({
        orderId: activeOrder.id,
        orderNum: displayOrderNum || undefined,
        title: t("notifications.restaurantOfferChangesTitle", "Клиент запросил изменения"),
        message: t("notifications.restaurantOfferChangesDesc", { orderNum: displayOrderNum }),
        status: 7,
        targetRole: "supplier",
        deepLink: `/supplier/orders/${activeOrder.id}`,
      });

      showToast({
        title: t("orders.changesSentTitle"),
        description: t("orders.changesSentDesc", { supplier: activeOrder.supplierName }),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("orders.couldNotSendChanges"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsActionLoading(false);
    }
  }

  async function handleRepeatOrder() {
    setIsActionLoading(true);
    try {
      const res = await backendRepeatOrder(activeOrder.id);
      showToast({
        title: t("orders.orderRepeatedTitle"),
        description: res.message || t("orders.orderRepeatedDesc"),
        variant: "success",
      });
      if (res.newOrderId) {
        navigate(`/horeca/orders/${res.newOrderId}`);
      }
    } catch (error) {
      showToast({
        title: t("orders.couldNotRepeatOrder"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsActionLoading(false);
    }
  }

  async function handleCancelOrder() {
    if (isPurchasingEmployee) {
      showToast({
        title: t("orders.actionNotPermitted"),
        description: t("orders.purchasingCannotCancel"),
        variant: "error",
      });
      return;
    }
    if (!confirm(t("orders.confirmCancelOrder"))) return;

    setIsActionLoading(true);
    try {
      await backendCancelOrder(activeOrder.id);
      const nextOrder = {
        ...activeOrder,
        status: "Cancelled" as const,
        history: [
          ...activeOrder.history,
          {
            id: `restaurant-cancelled-${Date.now()}`,
            actor: "restaurant" as const,
            label: "Order cancelled",
            date: new Date().toISOString(),
          },
        ],
      };
      setOrder(nextOrder);
      setStatus("Cancelled");
      await saveOrder(nextOrder).catch(() => {});

      const displayOrderNum = activeOrder.orderNumber || activeOrder.orderNum || (!isGuid(activeOrder.id) ? activeOrder.id : "");
      broadcastOrderNotification({
        orderId: activeOrder.id,
        orderNum: displayOrderNum || undefined,
        title: t("notifications.orderCancelledTitle", "Заказ отменен"),
        message: t("notifications.orderCancelledDesc", { orderNum: displayOrderNum }),
        status: 7,
        targetRole: "supplier",
        deepLink: `/supplier/orders/${activeOrder.id}`,
      });

      showToast({
        title: t("orders.orderCancelledToastTitle"),
        description: t("orders.orderCancelledToastDesc"),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("orders.couldNotCancelOrder"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsActionLoading(false);
    }
  }

  async function handleApproveOrder() {
    if (isPurchasingEmployee) {
      showToast({
        title: t("orders.actionNotPermitted"),
        description: t("orders.purchasingCannotApprove"),
        variant: "error",
      });
      return;
    }

    setIsActionLoading(true);
    try {
      await backendApproveOrder(activeOrder.id);
      const nextOrder = {
        ...activeOrder,
        status: "Confirmed" as const,
        history: [
          ...activeOrder.history,
          {
            id: `restaurant-approved-${Date.now()}`,
            actor: "restaurant" as const,
            label: "Order approved",
            date: new Date().toISOString(),
          },
        ],
      };
      setOrder(nextOrder);
      setStatus("Confirmed");
      await saveOrder(nextOrder).catch(() => {});
      showToast({
        title: t("orders.orderApprovedToastTitle"),
        description: t("orders.orderApprovedToastDesc"),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("orders.couldNotApproveOrder"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsActionLoading(false);
    }
  }

  async function handleExportOrder() {
    if (!softWareName || status !== "Delivered") return;
    setIsExporting(true);
    try {
      const { blob, fileName } = await exportOrderForSoftware(activeOrder.id, {
        softWareName,
        lang: language,
      });
      triggerBrowserFileDownload(blob, fileName);
      showToast({
        title: t("orders.exportSuccessTitle", { software: softWareName }),
        description: t("orders.exportSuccessDesc", { fileName }),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("orders.exportFailedTitle"),
        description: error instanceof Error ? error.message : t("common.tryAgain"),
        variant: "error",
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <DashboardPageContent className="pb-12">
      <DashboardPageHeader className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/horeca/orders"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t("orders.backToOrders")}
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {canRespond ? (
              isEditing ? (
                <>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={cancelEditing}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] disabled:opacity-50"
                  >
                    <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t("common.cancel")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={handleSendChanges}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{isActionLoading ? t("orders.sendingChanges") : t("orders.sendChangesToSupplier")}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={() => setIsEditing(true)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-[#22252e] transition hover:bg-[#f7f8fa] disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("orders.requestChanges")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={handleAcceptOffer}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95 disabled:opacity-50"
                  >
                    <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isActionLoading ? t("orders.acceptingOffer") : t("orders.acceptOffer")}</span>
                  </button>
                </>
              )
            ) : null}

            {status === "New" && !canRespond ? (
              <button
                type="button"
                disabled={isActionLoading || isPurchasingEmployee}
                title={isPurchasingEmployee ? t("orders.purchasingCannotApprove") : undefined}
                onClick={handleApproveOrder}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isActionLoading ? t("orders.approvingOrder") : t("orders.approveOrder")}</span>
              </button>
            ) : null}

            {status !== "Delivered" && status !== "Cancelled" && !isEditing ? (
              <button
                type="button"
                disabled={isActionLoading || isPurchasingEmployee}
                title={isPurchasingEmployee ? t("orders.purchasingCannotCancel") : undefined}
                onClick={handleCancelOrder}
                className="btn-danger inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-center text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t("orders.cancelOrder")}</span>
              </button>
            ) : null}

            {status === "Delivered" && softWareName && !isEditing ? (
              <button
                type="button"
                disabled={isActionLoading || isExporting}
                onClick={() => void handleExportOrder()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#bbf7d0] bg-[#ecfdf3] px-5 py-2.5 text-center text-[13px] font-semibold text-[#15803d] shadow-[0_6px_16px_rgba(21,128,61,0.12)] transition hover:bg-[#dcfce7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isExporting ? (
                  <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isExporting
                    ? t("orders.exportingToSoftware", { software: softWareName })
                    : t("orders.exportToSoftware", { software: softWareName })}
                </span>
                {!isExporting ? <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
              </button>
            ) : null}

            {!isEditing ? (
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleRepeatOrder}
                className={
                  status === "Delivered" || status === "Cancelled"
                    ? "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(232,93,134,0.28)] transition hover:brightness-95 disabled:opacity-50"
                    : "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-[#22252e] transition hover:bg-[#f7f8fa] disabled:opacity-50"
                }
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("orders.repeatOrder")}</span>
              </button>
            ) : null}
          </div>
        </div>
      </DashboardPageHeader>

      <header>
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#fff3f6] text-primary">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[#22252e]">
                {t("orders.title")} {order.orderNumber || order.orderNum || order.id}
              </h1>
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${horecaOrderStatusClasses[status]}`}
              >
                {getLocalizedOrderStatus(status, t, "horeca")}
              </span>
            </div>
            <p className="mt-0.5 text-[13.5px] text-[#5e6270]">
              {order.supplierName} · {t("orders.placedAtDate")} {formatOrderDate(order.placedAt, language)}
            </p>
          </div>
        </div>
      </header>

      <StatusBanner order={{ ...order, status }} isEditing={isEditing} t={t} language={language} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <section className="min-w-0 overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef0f5] px-6 py-5">
              <div>
                <SectionLabel>{t("orders.orderItems")}</SectionLabel>
                <p className="mt-1 text-[13.5px] text-[#5e6270]">
                  {isEditing
                    ? t("orders.setQuantitiesAndPrices")
                    : hasOffer
                      ? t("orders.whatYouAskedForNextToOffer")
                      : t("orders.whatYouAskedForPricesConfirmed")}
                </p>
              </div>
              <p className="text-[20px] font-bold tracking-tight text-[#22252e] tabular-nums">
                {formatAmd(offeredTotal, language)}
              </p>
            </div>

            <div className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#f7f8fa] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e6270]">
                  <tr>
                    <th className="sticky left-0 z-10 min-w-56 whitespace-nowrap border-b border-r border-[#eef0f5] bg-[#f7f8fa] px-6 py-3.5">
                      {t("common.product")}
                    </th>
                    <th className="min-w-32 whitespace-nowrap border-b border-[#eef0f5] px-4 py-3.5">
                      {t("orders.youRequested")}
                    </th>
                    {hasOffer ? (
                      <th className="min-w-48 whitespace-nowrap border-b border-[#eef0f5] px-4 py-3.5">
                        {isEditing ? t("orders.yourCounter") : t("orders.supplierOffer")}
                      </th>
                    ) : null}
                    <th className="whitespace-nowrap border-b border-[#eef0f5] px-4 py-3.5">
                      {t("common.comment")}
                    </th>
                    <th className="min-w-32 whitespace-nowrap border-b border-[#eef0f5] px-6 py-3.5 text-right">
                      {t("common.amount")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f5]">
                  {lines.map((line) => {
                    const requestedAmount = line.requestedPrice * line.requestedQuantity;
                    const offeredAmount = line.offeredPrice * line.offeredQuantity;

                    return (
                      <tr key={line.id} className="transition hover:bg-[#fafbfe]">
                        <td className="sticky left-0 z-10 border-r border-[#eef0f5] bg-white px-6 py-4">
                          <div className="flex min-w-44 items-center gap-3.5">
                            {line.image ? (
                              <img
                                src={line.image}
                                alt=""
                                className="h-11 w-11 shrink-0 rounded-[12px] object-cover ring-1 ring-[#e6e8ee]"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#f7f8fa] text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
                                <Package className="h-5 w-5" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#22252e]">{line.name}</p>
                              {line.isPromotionGift ? (
                                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fff3f6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#b83259]">
                                  <Gift className="h-3 w-3" aria-hidden="true" />
                                  {t("orders.freeGift")}
                                  {line.promotionTitle ? ` · ${line.promotionTitle}` : ""}
                                </p>
                              ) : null}
                              <p className="mt-0.5 text-xs text-[#5e6270]">{line.unit}</p>
                              <p className="mt-0.5 text-xs text-[#8a8f9e]">
                                {t("products.minOrder")}: {line.minimumOrderQuantity}{" "}
                                {line.minimumOrderQuantity === 1 ? t("common.unit") : t("common.units")}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-[#5e6270] tabular-nums">
                          {line.isPromotionGift
                            ? t("orders.freeGiftLine", {
                                count: line.requestedQuantity,
                                currency: t("common.amd"),
                              })
                            : `${line.requestedQuantity} × ${formatAmd(line.requestedPrice, language)}`}
                        </td>

                        {hasOffer ? (
                          <td className="px-4 py-4">
                            {isEditing ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  aria-label={`${t("common.quantity")}: ${line.name}`}
                                  value={line.offeredQuantity}
                                  type="number"
                                  min="0"
                                  onChange={(event) => updateLine(line.id, "offeredQuantity", event.target.value)}
                                  size="sm"
                                  className="h-9 w-16 px-2"
                                />
                                <span className="text-[#8a8f9e]">×</span>
                                <Input
                                  aria-label={`${t("common.price")}: ${line.name}`}
                                  value={line.offeredPrice}
                                  type="number"
                                  min="0"
                                  step="100"
                                  onChange={(event) => updateLine(line.id, "offeredPrice", event.target.value)}
                                  size="sm"
                                  className="h-9 w-24 px-2"
                                />
                              </div>
                            ) : (
                              <div>
                                <p className="flex flex-wrap items-center gap-1.5 font-medium text-[#22252e] tabular-nums">
                                  {line.offeredQuantity !== line.requestedQuantity ||
                                  line.offeredPrice !== line.requestedPrice ? (
                                    <span className="text-xs text-[#8a8f9e] line-through">
                                      {line.requestedQuantity} × {formatAmd(line.requestedPrice, language)} →
                                    </span>
                                  ) : null}
                                  <span
                                    className={
                                      line.offeredQuantity !== line.requestedQuantity ||
                                      line.offeredPrice !== line.requestedPrice
                                        ? "rounded-full border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 text-xs font-semibold text-[#92400e]"
                                        : ""
                                    }
                                  >
                                    {line.offeredQuantity} × {formatAmd(line.offeredPrice, language)}
                                  </span>
                                </p>
                                {line.offeredQuantity !== line.requestedQuantity ? (
                                  <p className="mt-0.5 text-xs font-medium text-[#b83259]">
                                    {line.requestedQuantity - line.offeredQuantity} {t("orders.shortOfRequest")}
                                  </p>
                                ) : null}
                              </div>
                            )}
                          </td>
                        ) : null}

                        <td className="px-4 py-4">
                          {isEditing ? (
                            <Input
                              aria-label={`${t("common.comment")}: ${line.name}`}
                              value={line.comment}
                              onChange={(event) => updateLine(line.id, "comment", event.target.value)}
                              placeholder={t("orders.addNote")}
                              size="sm"
                              className="h-9 px-2.5"
                            />
                          ) : (
                            <span className="text-[#5e6270]">{line.comment || "—"}</span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <p className="font-semibold text-[#22252e] tabular-nums">{formatAmd(offeredAmount, language)}</p>
                          {hasOffer ? (
                            <DeltaText
                              delta={offeredAmount - requestedAmount}
                              shortLineCount={line.offeredQuantity < line.requestedQuantity ? 1 : 0}
                              language={language}
                              className="mt-0.5 block text-xs"
                            />
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {hasOffer ? (
              <div className="flex justify-end border-t border-[#eef0f5] bg-[#f7f8fa] px-6 py-4">
                <dl className="w-full max-w-xs space-y-2 text-sm">
                  <div className="flex items-baseline justify-between gap-6">
                    <dt className="text-[#5e6270]">{t("orders.youRequested")}</dt>
                    <dd className="text-[#3f4451] tabular-nums">{formatAmd(requestedTotal, language)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-6">
                    <dt className="text-[#5e6270]">
                      {isEditing ? t("orders.yourCounter") : t("orders.supplierOffer")}
                    </dt>
                    <dd className="font-bold text-[#22252e] tabular-nums">{formatAmd(offeredTotal, language)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-6 border-t border-[#e6e8ee] pt-2">
                    <dt className="text-[#5e6270]">{t("orders.difference")}</dt>
                    <dd>
                      {totalDelta === 0 ? (
                        <span className="text-[#5e6270] tabular-nums">{t("orders.noChange")}</span>
                      ) : (
                        <DeltaText delta={totalDelta} shortLineCount={shortLineCount} language={language} />
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : null}
          </section>

          {isEditing ? (
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
              <SectionLabel>{t("orders.messageToSupplier")}</SectionLabel>
              <p className="mt-1 text-sm text-[#5e6270]">
                {t("orders.messageToSupplierSubtitle")}
              </p>
              <textarea
                value={messageToSupplier}
                onChange={(event) => setMessageToSupplier(event.target.value)}
                rows={3}
                placeholder={t("orders.messageToSupplierPlaceholder")}
                className="mt-4 block w-full rounded-[12px] border border-[#e3e6ec] bg-white px-4 py-3 text-sm text-[#22252e] placeholder:text-[#8a8f9e] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
              />
            </section>
          ) : null}

          <FulfilmentProgress
            status={status}
            deliveryDate={order.deliveryDate}
            supplierName={order.supplierName}
            t={t}
            language={language}
          />
        </div>

        <aside className="space-y-6">
          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <SectionLabel>{t("orders.supplier")}</SectionLabel>
            <p className="mt-3 text-[15px] font-bold text-[#22252e]">{order.supplierName}</p>
            <div className="mt-4 space-y-3 text-[13.5px] text-[#5e6270]">
              {order.supplierContactName && order.supplierContactName !== order.supplierName ? (
                <p className="flex items-center gap-2.5">
                  <UserRound className="h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                  <span>{order.supplierContactName}</span>
                </p>
              ) : null}
              {order.supplierPhone && order.supplierPhone !== "—" ? (
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                  <a
                    href={`tel:${String(order.supplierPhone).replace(/\s+/g, "")}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {order.supplierPhone}
                  </a>
                </p>
              ) : null}
              {order.supplierEmail && order.supplierEmail !== "—" ? (
                <p className="flex items-center gap-2.5 break-all">
                  <Mail className="h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                  <a href={`mailto:${order.supplierEmail}`} className="transition hover:text-primary">
                    {order.supplierEmail}
                  </a>
                </p>
              ) : null}
              {order.supplierAddress && order.supplierAddress !== "—" ? (
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                  <span>{order.supplierAddress}</span>
                </p>
              ) : null}
              {!order.supplierPhone && !order.supplierEmail && !order.supplierAddress ? (
                <p className="text-xs text-[#8a8f9e]">
                  {t("common.noContactDetails", "No contact details available.")}
                </p>
              ) : null}
            </div>
          </section>

          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <SectionLabel>{t("orders.delivery")}</SectionLabel>
            <div className="mt-4 space-y-3.5 text-[13.5px] text-[#5e6270]">
              <p className="flex gap-2.5">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-[#22252e]">
                    {formatOrderDate(order.deliveryDate, language)}
                  </span>
                  <span className="text-xs text-[#5e6270]">{t("orders.requestedDeliveryDate")}</span>
                </span>
              </p>
              <p className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8a8f9e]" aria-hidden="true" />
                <span>
                  {deliveryAddress.label ? (
                    <span className="block font-semibold text-[#22252e]">{deliveryAddress.label}</span>
                  ) : null}
                  <span className="block">{deliveryAddress.fullAddress}</span>
                  {deliveryAddress.contactPerson || deliveryAddress.contactPhone ? (
                    <span className="mt-1 block text-xs text-[#5e6270]">
                      {t("common.contact")}: {[deliveryAddress.contactPerson, deliveryAddress.contactPhone].filter(Boolean).join(" · ")}
                    </span>
                  ) : null}
                </span>
              </p>
            </div>
          </section>

          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <SectionLabel>{t("orders.activity")}</SectionLabel>
            <ol className="mt-4 space-y-4">
              {history.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      event.actor === "restaurant" ? "bg-primary" : "bg-[#c6cbd6]"
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#22252e]">
                      {getLocalizedOrderEventLabel(event.label, t)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5e6270]">
                      {formatOrderDateTime(event.date, language)}
                    </p>
                    {event.note ? (
                      <p className="mt-1.5 text-xs text-[#3f4451]">{event.note}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </DashboardPageContent>
  );
}
