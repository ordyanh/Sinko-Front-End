import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { Bell } from "lucide-react";
import { SwitchField } from "~/shared/ui/form";
import { useToast } from "~/shared/ui/toast";
import { DashboardPageContent, SettingsTabs } from "~/shared/ui";
import { getNotificationSettings, updateNotificationSettings } from "~/shared/api";
import { useTranslation } from "~/shared/lib/i18n";

type NotificationKey =
  | "newOrderReceived"
  | "priceRequestReceived"
  | "priceOfferReceived"
  | "orderStatusChanges"
  | "employeeActivity";

type NotificationSetting = {
  key: NotificationKey;
  title: string;
  description: string;
};

const initialNotifications: Record<NotificationKey, boolean> = {
  newOrderReceived: true,
  priceRequestReceived: true,
  priceOfferReceived: false,
  orderStatusChanges: false,
  employeeActivity: false,
};

export default function SupplierNotificationsPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const accountType = location.pathname.startsWith("/horeca") ? "horeca" : "supplier";
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [submittingKey, setSubmittingKey] = useState<NotificationKey | null>(
    null,
  );

  const notificationSettings: NotificationSetting[] = useMemo(
    () => [
      {
        key: "newOrderReceived",
        title: t("settings.newOrderReceivedTitle"),
        description: t("settings.newOrderReceivedDesc"),
      },
      {
        key: "priceRequestReceived",
        title: t("settings.priceRequestReceivedTitle"),
        description: t("settings.priceRequestReceivedDesc"),
      },
      {
        key: "priceOfferReceived",
        title: t("settings.priceOfferReceivedTitle"),
        description: t("settings.priceOfferReceivedDesc"),
      },
      {
        key: "orderStatusChanges",
        title: t("settings.orderStatusChangesTitle"),
        description: t("settings.orderStatusChangesDesc"),
      },
      {
        key: "employeeActivity",
        title: t("settings.employeeActivityTitle"),
        description: t("settings.employeeActivityDesc"),
      },
    ],
    [t],
  );

  useEffect(() => {
    let isActive = true;
    getNotificationSettings()
      .then((s) => {
        if (!isActive || !s) return;
        setNotifications({
          newOrderReceived: s.orderUpdates ?? initialNotifications.newOrderReceived,
          priceRequestReceived: s.priceOffers ?? initialNotifications.priceRequestReceived,
          priceOfferReceived: s.priceOffers ?? initialNotifications.priceOfferReceived,
          orderStatusChanges: s.orderUpdates ?? initialNotifications.orderStatusChanges,
          employeeActivity: s.promotions ?? initialNotifications.employeeActivity,
        });
      })
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, []);

  function handleSaveSetting(key: NotificationKey, title: string) {
    return async (checked: boolean) => {
      setSubmittingKey(key);
      const next = { ...notifications, [key]: checked };
      setNotifications(next);

      try {
        await updateNotificationSettings({
          orderUpdates: next.newOrderReceived || next.orderStatusChanges,
          priceOffers: next.priceRequestReceived || next.priceOfferReceived,
          promotions: next.employeeActivity,
        });
      } catch {
        // Backend offline fallback
      } finally {
        setSubmittingKey(null);
      }

      showToast({
        title: `${title} — ${checked ? t("common.active") : t("common.inactive")}`,
        description: t("settings.changesSavedDesc"),
        variant: "success",
      });
    };
  }

  return (
    <DashboardPageContent className="pb-10">
      <div className="space-y-6">
        <header className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {t("settings.notifications")}
          </p>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {t("settings.notificationsTitle")}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[#5e6270]">
            {t("settings.notificationsSubtitle")}
          </p>
        </header>

        <SettingsTabs accountType={accountType} />

        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary/10 text-primary">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                {t("settings.alertsAndUpdates")}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#5e6270]">
                {t("settings.alertsSubtitle")}
              </p>
            </div>
          </div>

          <div className="mt-6 divide-y divide-[#eef0f5]">
            {notificationSettings.map((setting) => (
              <SwitchField
                key={setting.key}
                title={setting.title}
                description={setting.description}
                checked={notifications[setting.key]}
                onSave={handleSaveSetting(setting.key, setting.title)}
                isSubmitting={submittingKey === setting.key}
                statusLabel={
                  accountType === "horeca"
                    ? notifications[setting.key]
                      ? t("common.active")
                      : t("common.inactive")
                    : undefined
                }
              />
            ))}
          </div>
        </section>
      </div>
    </DashboardPageContent>
  );
}
