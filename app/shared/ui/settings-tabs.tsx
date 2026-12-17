import { NavLink } from "react-router";
import { Bell, Building2, ShieldUser, Tags } from "lucide-react";
import { useTranslation } from "~/shared/lib/i18n";

type SettingsTabsProps = {
  accountType: "supplier" | "horeca";
  className?: string;
};

/**
 * SYNKO floating pill tab bar for Settings pages (Figma 342:817 / 362:1991).
 */
export default function SettingsTabs({
  accountType,
  className = "",
}: SettingsTabsProps) {
  const { t } = useTranslation();
  const base = accountType === "supplier" ? "/supplier/settings" : "/horeca/settings";

  const tabs = [
    {
      href: `${base}/company-information`,
      label: t("nav.companyInformation", "Company details"),
      icon: Building2,
    },
    ...(accountType === "supplier"
      ? [
          {
            href: `${base}/supplier-profile`,
            label: t("nav.supplierProfile", "Supplier profile"),
            icon: Tags,
          },
        ]
      : []),
    {
      href: `${base}/notifications`,
      label: t("nav.notifications", "Notifications"),
      icon: Bell,
    },
    {
      href: `${base}/account`,
      label: t("nav.account", "Account"),
      icon: ShieldUser,
    },
  ];

  return (
    <nav
      aria-label={t("nav.settings", "Settings")}
      className={`inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-[#e6e8ee] bg-white p-1 shadow-[0_6px_18px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-[#131b2a] ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.href}
            to={tab.href}
            className={({ isActive }) =>
              `inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                isActive
                  ? "bg-primary text-primary-content shadow-xs"
                  : "text-[#3f4451] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
