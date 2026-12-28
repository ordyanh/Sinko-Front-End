import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { Bell, CheckCheck, X, ArrowRight, Gift, Sparkles, type LucideIcon } from "lucide-react";
import { useTranslation } from "~/shared/lib/i18n";
import {
  getNotificationTheme,
  isGuid,
  sanitizeOrderText,
  localizeNotification,
  type NotificationStatusKind,
} from "~/shared/api/notifications";

export type DashboardNotification = {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: LucideIcon;
  accentClassName: string;
  unread?: boolean;
  orderId?: string;
  orderNum?: string;
  status?: number;
  statusKind?: NotificationStatusKind;
  deepLink?: string;
  onOpen?: () => void;
};

type NotificationDrawerProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  notifications: DashboardNotification[];
  onMarkAllRead?: () => void;
  onOpenOrder?: (orderId?: string, deepLink?: string) => void;
  isConnected?: boolean;
};

export default function NotificationDrawer({
  open,
  onClose,
  notifications,
  onMarkAllRead,
  onOpenOrder,
  isConnected = false,
}: NotificationDrawerProps) {
  const { t } = useTranslation();
  const unreadCount = notifications.filter((notification) => notification.unread).length;

  const handleOpenItem = (notification: DashboardNotification) => {
    if (notification.onOpen) {
      notification.onOpen();
    } else if (onOpenOrder) {
      onOpenOrder(notification.orderId, notification.deepLink);
    }
    onClose(false);
  };

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-[#212633]/35 backdrop-blur-[4px] transition duration-200 data-closed:opacity-0" />
      <div className="fixed inset-0 flex justify-end">
        <DialogPanel className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-[0_24px_60px_rgba(15,23,42,0.22)] transition duration-300 data-closed:translate-x-full dark:bg-[#131b2a]">
          <div className="flex items-start justify-between border-b border-[#e6e8ee] bg-[#f7f8fa] px-6 py-5 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#3f4451] dark:text-slate-300">
                <Bell className="h-3.5 w-3.5 text-[#5e6270]" aria-hidden="true" />
                {t("notifications.updates", "Updates")}
                {isConnected ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#bbf7d0] bg-[#ecfdf3] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.06em] text-[#15803d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a] animate-pulse" />
                    {t("notifications.live", "Live")}
                  </span>
                ) : null}
              </div>
              <DialogTitle className="mt-1 text-xl font-semibold tracking-[-0.015em] text-[#22252e] dark:text-white">
                {t("notifications.title", "Notifications")}
              </DialogTitle>
              <p className="mt-0.5 text-sm text-[#5e6270] dark:text-slate-400">
                {unreadCount > 0
                  ? `${unreadCount} ${unreadCount === 1 ? t("notifications.newUpdate", "new update") : t("notifications.newUpdates", "new updates")}`
                  : t("notifications.allCaughtUp", "You’re all caught up")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && onMarkAllRead ? (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-3.5 py-2 text-center text-xs font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] hover:text-[#22252e] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  title={t("notifications.markAllRead", "Mark all as read")}
                >
                  <CheckCheck className="h-4 w-4 shrink-0 text-primary" />
                  <span className="hidden sm:inline">{t("notifications.markAllRead", "Mark all as read")}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => onClose(false)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#5e6270] transition hover:bg-[#e6e8ee]/60 hover:text-[#22252e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={t("notifications.close", "Close notifications")}
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {notifications.length > 0 ? (
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              <ul className="space-y-3" aria-label={t("notifications.title", "Notifications")}>
                {notifications.map((notification) => {
                  const localized = localizeNotification(
                    notification.title,
                    notification.detail,
                    notification.orderNum,
                    notification.orderId,
                    t,
                  );
                  const theme = getNotificationTheme({
                    status: notification.status,
                    notificationType: notification.statusKind === "promotion" ? 50 : undefined,
                    title: localized.title,
                    message: localized.message,
                    relatedId: notification.deepLink?.includes("/promotions/") ? "promo-item" : undefined,
                  }, t);
                  const isPromo = theme.kind === "promotion";
                  const Icon = isPromo ? Gift : notification.icon;
                  const hasOrderLink = Boolean(
                    notification.orderId || notification.deepLink || notification.onOpen || isPromo,
                  );

                  return (
                    <li
                      key={notification.id}
                      className={`relative flex flex-col gap-2 rounded-[18px] border p-4 transition hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)] ${
                        notification.unread
                          ? isPromo
                            ? `${theme.bgClass} ${theme.borderClass} ring-1 ring-purple-400/35`
                            : `${theme.bgClass} ${theme.borderClass}`
                          : "border-[#e6e8ee] bg-white hover:border-[#d5d9e2] dark:border-slate-800 dark:bg-[#131b2a]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            notification.unread
                              ? theme.iconBg
                              : "bg-[#f7f8fa] text-[#3f4451] dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${isPromo ? "animate-pulse" : ""}`} aria-hidden="true" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
                              >
                                {isPromo ? <Sparkles className="h-2.5 w-2.5" /> : null}
                                {theme.badgeLabel}
                              </span>

                              {notification.orderNum || (notification.orderId && !isGuid(notification.orderId)) ? (
                                <span className="text-[11px] font-medium text-[#5e6270] tabular-nums dark:text-slate-400">
                                  #{notification.orderNum || notification.orderId}
                                </span>
                              ) : null}
                            </div>

                            {notification.time && notification.time !== "Invalid Date" ? (
                              <time className="shrink-0 pt-0.5 text-[11px] font-medium text-[#8a8f9e]">
                                {notification.time}
                              </time>
                            ) : null}
                          </div>

                          <p className="mt-1.5 text-sm font-semibold leading-5 text-[#22252e] dark:text-white">
                            {localized.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-[#5e6270] dark:text-slate-400">
                            {localized.message}
                          </p>

                          {hasOrderLink ? (
                            <div className="mt-3 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => handleOpenItem(notification)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition active:scale-95 ${theme.actionButtonClass}`}
                              >
                                <span>{t("common.open")}</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <CheckCheck className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-4 font-semibold text-slate-900">
                {t("notifications.emptyTitle", "No notifications yet")}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {t("notifications.emptyDesc", "New activity will appear here.")}
              </p>
            </div>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
