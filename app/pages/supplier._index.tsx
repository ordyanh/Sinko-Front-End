import {
  ArrowRight,
  BellRing,
  Clock3,
  Megaphone,
  MoreHorizontal,
  PackagePlus,
  ShoppingBag,
  Truck,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  getSupplierDashboard,
  getNotifications,
  formatNotificationTime,
  localizeNotification,
  type SupplierDashboardDto,
} from "~/shared/api";
import {
  getLoggedInUser,
  getOrdersForSupplier,
  ORDERS_UPDATED_EVENT,
  type StoredOrder,
} from "~/shared/lib/indexed-db";
import { NOTIFICATION_RECEIVED_EVENT } from "~/shared/api/notification-socket";
import { useTranslation } from "~/shared/lib/i18n";

type DashboardNotificationView = {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  icon: typeof ShoppingBag;
  href: string;
};

type OrderCounts = Record<"new" | "inProgress" | "closed", number>;

function countOrdersByStatus(orders: StoredOrder[]): OrderCounts {
  return orders.reduce<OrderCounts>(
    (counts, order) => {
      if (order.status === "New" || order.status === "Rejected") {
        counts.new += 1;
      } else if (
        order.status === "Waiting for restaurant confirmation" ||
        order.status === "Confirmed" ||
        order.status === "Preparing" ||
        order.status === "Shipped"
      ) {
        counts.inProgress += 1;
      } else if (
        order.status === "Delivered" ||
        order.status === "Cancelled"
      ) {
        counts.closed += 1;
      }
      return counts;
    },
    { new: 0, inProgress: 0, closed: 0 },
  );
}

/**
 * Rounded-cap SVG Donut Chart matching Figma 288:443
 */
function OrderStatusDonut({
  counts,
  total,
  totalLabel,
}: {
  counts: OrderCounts;
  total: number;
  totalLabel: string;
}) {
  const radius = 82;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: "new", value: counts.new, color: "#3b82f6" },
    { key: "inProgress", value: counts.inProgress, color: "#f59e0b" },
    { key: "closed", value: counts.closed, color: "#22c55e" },
  ].filter((s) => s.value > 0);

  const gap = segments.length > 1 ? 16 : 0;
  let offset = 0;

  return (
    <div className="relative flex h-[200px] w-[200px] shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`${total} ${totalLabel}`}
      >
        {/* Background track */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#eef1f6] dark:text-slate-800"
        />
        {total > 0
          ? segments.map((seg) => {
              const rawLen = (seg.value / total) * circumference;
              const dashLen = Math.max(4, rawLen - gap);
              const dashOffset = -offset;
              offset += rawLen;

              return (
                <circle
                  key={seg.key}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${dashLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              );
            })
          : null}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[36px] font-semibold leading-[42px] tracking-[-0.02em] text-[#22252e] tabular-nums dark:text-white">
          {total}
        </span>
        <span className="mt-0.5 text-[13px] text-[#5e6270] dark:text-slate-400">
          {totalLabel}
        </span>
      </div>
    </div>
  );
}

export default function SupplierPage() {
  const { t, language } = useTranslation();
  const [orderCounts, setOrderCounts] = useState<OrderCounts>({
    new: 0,
    inProgress: 0,
    closed: 0,
  });
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [notifications, setNotifications] = useState<DashboardNotificationView[]>([]);
  const [companyName, setCompanyName] = useState<string>("");
  const [, setDashboardData] = useState<SupplierDashboardDto | null>(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadData() {
      const user = await getLoggedInUser();
      if (!user || user.role !== "supplier") return;
      if (user.companyName) setCompanyName(user.companyName);

      const orders = await getOrdersForSupplier(user.id);
      if (isCurrent) {
        setOrderCounts(countOrdersByStatus(orders));
      }

      try {
        const backendNotifs = await getNotifications();
        if (Array.isArray(backendNotifs) && backendNotifs.length > 0 && isCurrent) {
          setNotifications(
            backendNotifs.slice(0, 5).map((n, index) => ({
              id: n.id || `${n.title}-${index}`,
              title: n.title,
              detail: n.message,
              time: formatNotificationTime(n.createdAt || n.creationDate, t, language),
              unread: !n.isRead,
              icon: n.title.toLowerCase().includes("order") ? ShoppingBag : BellRing,
              href: n.orderId ? `/supplier/orders/${n.orderId}` : "/supplier/orders",
            })),
          );
        }
      } catch {
        // fallback
      }

      try {
        const db = await getSupplierDashboard();
        if (db && isCurrent) {
          setDashboardData(db);
        }
      } catch {
        // fallback
      }
    }

    function refreshOrderCounts() {
      void loadData();
    }

    void loadData().finally(() => {
      if (isCurrent) setIsLoadingOrders(false);
    });
    window.addEventListener(ORDERS_UPDATED_EVENT, refreshOrderCounts);
    window.addEventListener(NOTIFICATION_RECEIVED_EVENT, refreshOrderCounts);

    return () => {
      isCurrent = false;
      window.removeEventListener(ORDERS_UPDATED_EVENT, refreshOrderCounts);
      window.removeEventListener(NOTIFICATION_RECEIVED_EVENT, refreshOrderCounts);
    };
  }, [t, language]);

  const totalOrders =
    orderCounts.new + orderCounts.inProgress + orderCounts.closed;

  const pct = (value: number) =>
    totalOrders > 0 ? Math.round((value / totalOrders) * 100) : 0;

  const kpiCards = [
    {
      key: "new",
      label: t("dashboard.newOrders"),
      value: orderCounts.new,
      percent: pct(orderCounts.new),
      description: t("dashboard.newOrdersDesc"),
      href: "/supplier/orders?overview=new",
      icon: BellRing,
      iconColor: "text-[#2563eb]",
      dotColor: "bg-[#3b82f6]",
    },
    {
      key: "inProgress",
      label: t("dashboard.inProgressOrders"),
      value: orderCounts.inProgress,
      percent: pct(orderCounts.inProgress),
      description: t("dashboard.inProgressOrdersDesc"),
      href: "/supplier/orders?overview=in-progress",
      icon: Clock3,
      iconColor: "text-[#b45309]",
      dotColor: "bg-[#f59e0b]",
    },
    {
      key: "closed",
      label: t("dashboard.completedOrders"),
      value: orderCounts.closed,
      percent: pct(orderCounts.closed),
      description: t("dashboard.completedOrdersDesc"),
      href: "/supplier/orders?overview=closed",
      icon: Truck,
      iconColor: "text-[#15803d]",
      dotColor: "bg-[#22c55e]",
    },
  ];

  const quickActions = [
    {
      label: t("dashboard.addProduct"),
      description: t("dashboard.addProductDesc"),
      href: "/supplier/products/new",
      icon: PackagePlus,
      outerBg: "bg-[#eef4ff] dark:bg-blue-950/35",
      innerBg: "bg-[#d6e4fd] dark:bg-blue-900/50",
      sweepBg: "bg-[#2563eb]",
      titleColor: "text-[#1e3a8a] dark:text-blue-100",
      descColor: "text-[#1e40af] dark:text-blue-300",
      iconColor: "text-[#1d4ed8] dark:text-blue-200",
      arrowColor: "text-[#1e3a8a] dark:text-blue-200",
    },
    {
      label: t("dashboard.addEmployee"),
      description: t("dashboard.addEmployeeDesc"),
      href: "/supplier/employees?create=true",
      icon: UsersRound,
      outerBg: "bg-[#f5f1fe] dark:bg-violet-950/35",
      innerBg: "bg-[#e6ddfd] dark:bg-violet-900/50",
      sweepBg: "bg-[#7c3aed]",
      titleColor: "text-[#4c1d95] dark:text-violet-100",
      descColor: "text-[#5b21b6] dark:text-violet-300",
      iconColor: "text-[#6d28d9] dark:text-violet-200",
      arrowColor: "text-[#4c1d95] dark:text-violet-200",
    },
    {
      label: t("dashboard.createPromotion"),
      description: t("dashboard.createPromotionDesc"),
      href: "/supplier/promotions/new",
      icon: Megaphone,
      outerBg: "bg-[#fef6e9] dark:bg-amber-950/35",
      innerBg: "bg-[#fbe3be] dark:bg-amber-900/50",
      sweepBg: "bg-[#b45309]",
      titleColor: "text-[#78350f] dark:text-amber-100",
      descColor: "text-[#7c3a0b] dark:text-amber-300",
      iconColor: "text-[#b45309] dark:text-amber-200",
      arrowColor: "text-[#78350f] dark:text-amber-200",
    },
  ];

  return (
    <div className="space-y-6 pb-4">
      {/* Main Overview Card (Figma 288:380) */}
      <section className="rounded-[32px] border border-[#e6e8ee]/70 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-8 dark:border-slate-800 dark:bg-[#131b2a]">
        {/* Overview Header */}
        <header>
          <h1 className="text-[32px] font-semibold leading-[42px] tracking-[-0.02em] text-[#22252e] sm:text-[36px] sm:leading-[44px] dark:text-white">
            {t("dashboard.overview", "Overview")}
          </h1>
          <p className="mt-1.5 text-[15px] leading-[22px] text-[#5e6270] dark:text-slate-400">
            {t("dashboard.goodMorning")}
            {companyName ? `, ${companyName}` : ""}. {t("dashboard.businessPulse")}
          </p>
        </header>

        {/* Quick Overview Frosted Gradient Panel (Figma 294:38) */}
        <div className="relative mt-6 overflow-hidden rounded-[24px] border border-[#e3ebfa] bg-gradient-to-r from-[#f1f6ff] to-[#f8fafc] p-5 sm:p-6 dark:border-slate-800 dark:from-blue-950/35 dark:to-[#182234]">
          {/* Soft ambient blue glow bottom-left */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-10 h-[280px] w-[280px] rounded-full bg-[#3b82f6]/20 blur-[70px]"
          />

          <div className="relative z-10">
            <h2 className="text-[20px] font-semibold leading-7 text-[#22252e] dark:text-white">
              {t("dashboard.quickStats", "Quick Overview")}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#5e6270] dark:text-slate-400">
              {t("dashboard.quickOverviewSubtitle", "Your order pipeline at a glance")}
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.key}
                    to={card.href}
                    className="group flex flex-col gap-1.5 rounded-[20px] border border-white/90 bg-white/75 px-6 py-5 shadow-[0_6px_18px_rgba(15,23,42,0.04)] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_26px_rgba(15,23,42,0.07)] dark:border-slate-700/80 dark:bg-[#131b2a]/85 dark:hover:bg-[#131b2a]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[40px] font-semibold leading-[48px] tracking-[-0.02em] text-[#22252e] tabular-nums dark:text-white">
                          {isLoadingOrders ? "—" : card.value}
                        </span>
                        <span className="text-sm text-[#5e6270] tabular-nums dark:text-slate-400">
                          ({card.percent}% {t("dashboard.ofOrders", "of orders")})
                        </span>
                      </div>
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/90 shadow-2xs dark:bg-slate-800">
                        <Icon className={`h-5 w-5 ${card.iconColor}`} aria-hidden="true" />
                      </span>
                    </div>

                    <p className="mt-1 text-base font-semibold text-[#22252e] dark:text-white">
                      {card.label}
                    </p>
                    <p className="text-[13px] leading-[18px] text-[#5e6270] dark:text-slate-400">
                      {card.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lower 2-Column Grid: Order status Donut + Quick Actions Pills (Figma 288:396) */}
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          {/* Order Status Donut Card (Figma 288:397) */}
          <div className="flex flex-col justify-between rounded-[24px] border border-[#e6e8ee] bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#131b2a]">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[20px] font-semibold leading-7 text-[#22252e] dark:text-white">
                {t("dashboard.orderOverview", "Order status")}
              </h2>
              <span className="text-[13px] text-[#5e6270] dark:text-slate-400">
                {isLoadingOrders
                  ? t("dashboard.syncingOrders")
                  : t("dashboard.updatedJustNow")}
              </span>
            </div>

            <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
              <OrderStatusDonut
                counts={orderCounts}
                total={totalOrders}
                totalLabel={t("dashboard.ordersTotal", "orders total")}
              />

              <div className="w-full flex-1 divide-y divide-[#e6e8ee] dark:divide-slate-800">
                {kpiCards.map((item) => (
                  <Link
                    key={`legend-${item.key}`}
                    to={item.href}
                    className="group flex items-center gap-3 py-3.5 transition hover:opacity-80"
                  >
                    <span
                      className={`h-3 w-3 shrink-0 rounded-full ${item.dotColor}`}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-[15px] font-medium text-[#22252e] group-hover:text-primary dark:text-slate-200">
                      {item.label}
                    </span>
                    <span className="text-[18px] font-semibold text-[#22252e] tabular-nums dark:text-white">
                      {isLoadingOrders ? "—" : item.value}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions Card (Figma 288:450) */}
          <div className="flex flex-col rounded-[24px] border border-[#e6e8ee] bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#131b2a]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#5e6270] dark:text-slate-400">
                  {t("dashboard.shortcuts")}
                </p>
                <h2 className="mt-1 text-[20px] font-semibold leading-7 text-[#22252e] dark:text-white">
                  {t("dashboard.quickActions")}
                </h2>
              </div>
              <Link
                to="/supplier/settings/company-information"
                aria-label={t("nav.settings")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] transition hover:bg-[#f7f8fa] hover:text-[#22252e] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    to={action.href}
                    className={`group relative flex w-full items-center overflow-hidden rounded-full transition-colors ${action.outerBg}`}
                  >
                    {/* Hover color sweep (Figma Quick action 380ms ease-out) */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 origin-left scale-x-0 rounded-full transition-transform duration-300 ease-out group-hover:scale-x-100 ${action.sweepBg}`}
                    />
                    <div
                      className={`relative z-10 flex min-w-0 flex-1 items-center gap-3 rounded-full py-2.5 pl-2.5 pr-5 transition-colors duration-300 group-hover:bg-transparent ${action.innerBg}`}
                    >
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/65 transition-colors duration-300 group-hover:border-white/30 group-hover:bg-white/20 dark:border-white/15 dark:bg-white/10">
                        <Icon
                          className={`h-5 w-5 transition-colors duration-300 group-hover:text-white ${action.iconColor}`}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-[15px] font-bold leading-[22px] transition-colors duration-300 group-hover:text-white ${action.titleColor}`}
                        >
                          {action.label}
                        </span>
                        <span
                          className={`block truncate text-[13px] leading-[18px] transition-colors duration-300 group-hover:text-white/90 ${action.descColor}`}
                        >
                          {action.description}
                        </span>
                      </span>
                    </div>
                    <span className="relative z-10 flex w-[52px] shrink-0 items-center justify-center">
                      <ArrowRight
                        className={`h-[18px] w-[18px] transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-white ${action.arrowColor}`}
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Notifications Card (Figma 314:370) */}
      <section
        className="overflow-hidden rounded-[24px] border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-[#131b2a]"
        aria-labelledby="notifications-heading"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-7 sm:py-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5e6270] dark:text-slate-400">
              {t("dashboard.stayInformed")}
            </p>
            <h2
              id="notifications-heading"
              className="mt-1 text-[20px] font-semibold leading-7 text-[#22252e] dark:text-white"
            >
              {t("dashboard.recentNotifications")}
            </h2>
          </div>

          {notifications.length > 0 ? (
            <Link
              to="/supplier/orders"
              className="inline-flex items-center rounded-full bg-[#eff6ff] px-3.5 py-1.5 text-xs font-semibold text-[#1d4ed8] transition hover:bg-[#dbeafe] dark:bg-blue-950/60 dark:text-blue-300"
            >
              {notifications.length} {t("common.details")}
            </Link>
          ) : null}
        </div>

        {notifications.length > 0 ? (
          <ul className="divide-y divide-[#e6e8ee] border-t border-[#e6e8ee] dark:divide-slate-800 dark:border-slate-800">
            {notifications.map((notification) => {
              const Icon = notification.icon;
              const loc = localizeNotification(
                notification.title,
                notification.detail,
                undefined,
                undefined,
                t,
              );
              return (
                <li key={notification.id}>
                  <Link
                    to={notification.href}
                    className="group flex items-start gap-3.5 px-6 py-4.5 transition hover:bg-[#f7f8fa] sm:px-7 dark:hover:bg-slate-800/60"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f7f8fa] text-[#3f4451] transition group-hover:bg-[#eff6ff] group-hover:text-[#2563eb] dark:bg-slate-800 dark:text-slate-300">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold leading-[22px] text-[#22252e] transition group-hover:text-[#2563eb] dark:text-white dark:group-hover:text-blue-400">
                        {loc.title}
                      </p>
                      <p className="mt-0.5 text-sm leading-5 text-[#5e6270] dark:text-slate-400">
                        {loc.message}
                      </p>
                    </div>
                    {notification.time && notification.time !== "Invalid Date" ? (
                      <time className="shrink-0 pt-0.5 text-[13px] text-[#5e6270] dark:text-slate-400">
                        {notification.time}
                      </time>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="border-t border-[#e6e8ee] px-7 py-10 text-center dark:border-slate-800">
            <p className="text-sm text-[#5e6270] dark:text-slate-400">
              {t("dashboard.noRecentNotifications")}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
