import { NavLink, useLocation, useNavigate } from "react-router";
import { Dialog, DialogBackdrop, DialogPanel } from "@headlessui/react";
import {
  Bell,
  Building2,
  ClipboardList,
  Package,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  ShieldUser,
  ShoppingBag,
  Store,
  Tags,
  Users,
  Users2,
  type LucideIcon,
  X,
  Truck,
  Gift,
} from "lucide-react";
import { useEffect, useState, useMemo, useRef, type FormEvent, type ReactNode } from "react";
import NotificationDrawer, {
  type DashboardNotification,
} from "./notification-drawer";
import NotificationToastContainer from "./notification-toast";
import { useNotificationCenter } from "~/shared/lib/use-notification-center";
import { getNotificationTheme, formatNotificationTime } from "~/shared/api/notifications";
import LanguageSwitcher from "./language-switcher";
import ThemeToggle from "./theme-toggle";
import { SynkoLogo, SynkoMark } from "./synko-logo";
import { getLocalizedEmployeeRole, useTranslation } from "~/shared/lib/i18n";
import {
  DashboardHeaderActionsContext,
  type DashboardHeaderActionContent,
} from "./dashboard-header-actions";
import {
  DashboardContentWidthContext,
  type DashboardContentWidth,
} from "./dashboard-content-width";

export type DashboardAccountType = "horeca" | "supplier";

export type DashboardMenuLink = {
  label: string;
  href: string;
  end?: boolean;
  title?: string;
  description?: string;
  submenuLinks?: DashboardSubMenuLink[];
};

export type DashboardSubMenuLink = {
  label: string;
  href: string;
};

const menuIcons: Record<string, LucideIcon> = {
  Dashboard: LayoutGrid,
  Products: Package,
  Suppliers: Store,
  Customers: Users2,
  Orders: ClipboardList,
  Promotions: Megaphone,
  Settings: Settings,
  "Company Information": Building2,
  "Supplier profile": Tags,
  Employees: Users,
  Notifications: Bell,
  Account: ShieldUser,
};

function getIconForLabel(label: string) {
  return menuIcons[label] ?? ChevronRight;
}

function getNavLabel(label: string, t: (k: string, f?: string) => string): string {
  const map: Record<string, string> = {
    Dashboard: "nav.dashboard",
    Products: "nav.products",
    Suppliers: "nav.suppliers",
    Customers: "nav.customers",
    Orders: "nav.orders",
    Employees: "nav.employees",
    Promotions: "nav.promotions",
    Settings: "nav.settings",
    "Company Information": "nav.companyInformation",
    "Supplier profile": "nav.supplierProfile",
    Account: "nav.account",
    Notifications: "nav.notifications",
    Cart: "nav.cart",
  };
  return map[label] ? t(map[label], label) : label;
}

type DashboardLayoutProps = {
  accountType: DashboardAccountType;
  menuLinks: DashboardMenuLink[];
  userName: string;
  companyName: string;
  logoutHref?: string;
  notifications?: DashboardNotification[];
  desktopHeaderAction?: ReactNode;
  mobileHeaderAction?: ReactNode;
  children?: ReactNode;
};

function getInitials(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "S";
  const [firstWord = "", secondWord = ""] = trimmed.split(/\s+/);
  const firstChar = firstWord.charAt(0).toUpperCase();
  const secondChar = secondWord.charAt(0).toUpperCase();
  return `${firstChar}${secondChar}`.trim() || "S";
}

export default function DashboardLayout({
  accountType,
  menuLinks,
  userName,
  companyName,
  logoutHref = "/login",
  notifications = [],
  desktopHeaderAction,
  mobileHeaderAction,
  children,
}: DashboardLayoutProps) {
  const initials = getInitials(companyName || userName);
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [pageHeaderActions, setPageHeaderActions] =
    useState<DashboardHeaderActionContent | null>(null);
  const [contentWidth, setContentWidth] =
    useState<DashboardContentWidth>("full");
  const [mobileExpandedSubmenus, setMobileExpandedSubmenus] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, []);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    if (isUserMenuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isUserMenuOpen]);

  function isPathWithin(basePath: string) {
    return (
      location.pathname === basePath ||
      location.pathname.startsWith(`${basePath}/`)
    );
  }

  function isMenuItemActive(item: DashboardMenuLink) {
    if (item.end) {
      return location.pathname === item.href;
    }
    return isPathWithin(item.href);
  }

  const activeMenuItem = useMemo(() => {
    for (const item of menuLinks) {
      if (item.submenuLinks?.some((sub) => isPathWithin(sub.href))) {
        const sub = item.submenuLinks.find((s) => isPathWithin(s.href));
        return { parent: item, current: sub ?? item };
      }
      if (isMenuItemActive(item)) {
        return { parent: null, current: item };
      }
    }
    return { parent: null, current: menuLinks[0] ?? null };
  }, [location.pathname, menuLinks]);

  const notifCenter = useNotificationCenter(accountType);

  const displayNotifications: DashboardNotification[] = useMemo(() => {
    if (notifCenter.notifications.length > 0) {
      return notifCenter.notifications.map((n) => {
        const theme = getNotificationTheme(n, t);
        const isDelivery =
          n.title.toLowerCase().includes("delivery") ||
          n.message.toLowerCase().includes("delivery") ||
          n.message.toLowerCase().includes("առաքում");
        const isOrder =
          n.title.toLowerCase().includes("order") ||
          n.message.toLowerCase().includes("order") ||
          n.message.toLowerCase().includes("պատվեր");

        let Icon = ShoppingBag;
        if (theme.kind === "promotion") Icon = Gift;
        else if (isDelivery) Icon = Truck;
        else if (theme.kind === "confirmed") Icon = Package;
        else if (theme.kind === "rejected") Icon = X;
        else if (isOrder) Icon = ShoppingBag;

        return {
          id: n.id,
          title: n.title,
          detail: n.message,
          time: formatNotificationTime(n.createdAt || n.creationDate, t, language),
          icon: Icon,
          accentClassName: n.isRead
            ? "bg-[#f7f8fa] text-[#5e6270]"
            : theme.iconBg,
          unread: !n.isRead,
          orderId: n.orderId,
          orderNum: n.orderNum,
          status: n.status,
          statusKind: theme.kind,
          deepLink: n.deepLink,
          onOpen: () => {
            void notifCenter.markAsRead(n.id);
            notifCenter.openOrder(n.orderId, n.deepLink);
          },
        };
      });
    }

    return notifications;
  }, [language, notifCenter, notifications, t]);

  const [hasDismissedBadge, setHasDismissedBadge] = useState(false);
  const [prevUnreadCount, setPrevUnreadCount] = useState(0);

  useEffect(() => {
    if (isNotificationsOpen) {
      setHasDismissedBadge(true);
      void notifCenter.markAllRead();
    }
  }, [isNotificationsOpen, notifCenter]);

  useEffect(() => {
    if (notifCenter.unreadCount > prevUnreadCount) {
      setHasDismissedBadge(false);
    }
    setPrevUnreadCount(notifCenter.unreadCount);
  }, [notifCenter.unreadCount, prevUnreadCount]);

  const effectiveUnreadCount = hasDismissedBadge
    ? 0
    : notifCenter.unreadCount > 0
      ? notifCenter.unreadCount
      : notifications.filter((notification) => notification.unread).length;

  const isHoreca = accountType === "horeca";
  const logoAccent = isHoreca ? "horeca" : "blue";
  const portalHomeHref = isHoreca ? "/horeca" : "/supplier";
  const settingsHref = isHoreca
    ? "/horeca/settings/company-information"
    : "/supplier/settings/company-information";

  function handleGlobalSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    if (isHoreca) {
      navigate(`/horeca/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate(`/supplier/orders?search=${encodeURIComponent(q)}`);
    }
  }

  const notificationButton = (
    <button
      type="button"
      onClick={() => {
        setIsNotificationsOpen(true);
        setHasDismissedBadge(true);
        void notifCenter.markAllRead();
      }}
      className="relative inline-flex h-10 w-10 lg:h-12 lg:w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#22252e] shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition hover:border-primary/35 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-800 dark:bg-[#131b2a] dark:text-slate-200 dark:hover:border-slate-700"
      aria-label={`${t("notifications.title", "Notifications")}${effectiveUnreadCount > 0 ? `, ${effectiveUnreadCount}` : ""}`}
    >
      <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      {notifCenter.isConnected && effectiveUnreadCount === 0 ? (
        <span
          className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#131b2a]"
          title={t("notifications.liveConnected", "Live WebSocket Connected")}
        />
      ) : null}
      {effectiveUnreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white tabular-nums shadow-xs dark:ring-[#131b2a]">
          {effectiveUnreadCount > 99 ? "99+" : effectiveUnreadCount}
        </span>
      ) : null}
    </button>
  );

  const mobileBottomLinks = menuLinks.slice(0, 4);

  return (
    <DashboardContentWidthContext.Provider value={setContentWidth}>
      <DashboardHeaderActionsContext.Provider value={setPageHeaderActions}>
        <div
          data-account-type={accountType}
          className="flex h-dvh w-full overflow-hidden bg-[#f7f7fa] text-[#22252e] dark:bg-[#0b0f17] dark:text-slate-100"
        >
          {/* Desktop Floating Icon Rail (Figma 288:302 / 360:1043) */}
          <aside
            aria-label={t("common.primaryNavigation")}
            className="hidden lg:flex lg:w-[88px] lg:shrink-0 lg:flex-col lg:items-center lg:gap-4 lg:py-6 lg:pl-6"
          >
            {/* Top Circular Logo Mark */}
            <NavLink
              to={portalHomeHref}
              title="SYNKO"
              aria-label="SYNKO"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#e6e8ee] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition hover:scale-[1.03] hover:border-primary/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-800 dark:bg-[#131b2a]"
            >
              <SynkoMark accent={logoAccent} className="h-[30px] w-[18px]" />
            </NavLink>

            {/* Floating Pill Navigation Rail */}
            <nav className="flex flex-col items-center gap-2 rounded-full border border-[#e6e8ee] bg-white p-2.5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-[#131b2a]">
              {menuLinks.map((item) => {
                const submenuLinks = item.submenuLinks ?? [];
                const hasActiveChild = submenuLinks.some((submenuItem) =>
                  isPathWithin(submenuItem.href),
                );
                const itemIsActive =
                  submenuLinks.length > 0
                    ? isMenuItemActive(item) || hasActiveChild
                    : isMenuItemActive(item);
                const ItemIcon = getIconForLabel(item.label);
                const translatedLabel = getNavLabel(item.label, t);
                const targetHref =
                  submenuLinks.length > 0 ? submenuLinks[0].href : item.href;

                return (
                  <div
                    key={item.href + item.label}
                    className="group relative flex items-center justify-center"
                  >
                    <NavLink
                      to={targetHref}
                      end={item.end}
                      aria-label={translatedLabel}
                      className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                        itemIsActive
                          ? "bg-primary text-primary-content shadow-[0_6px_16px_rgba(15,23,42,0.12)]"
                          : "text-[#5e6270] hover:bg-[#f5f7fa] hover:text-[#22252e] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                      }`}
                    >
                      <ItemIcon size={20} strokeWidth={1.9} aria-hidden="true" />
                    </NavLink>

                    {/* Accessible Hover Tooltip */}
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-[calc(100%+14px)] z-50 whitespace-nowrap rounded-full bg-[#22252e] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-slate-800"
                    >
                      {translatedLabel}
                    </span>
                  </div>
                );
              })}
            </nav>

            <div className="flex-1" />

            {/* Bottom Circular Logout */}
            <div className="group relative flex items-center justify-center">
              <a
                href={logoutHref}
                aria-label={t("nav.logout")}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-800 dark:bg-[#131b2a] dark:text-slate-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
              >
                <LogOut size={20} strokeWidth={1.9} aria-hidden="true" />
              </a>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-[calc(100%+14px)] z-50 whitespace-nowrap rounded-full bg-[#22252e] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-slate-800"
              >
                {t("nav.logout")}
              </span>
            </div>
          </aside>

          {/* Main Content Column */}
          <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
            {/* Mobile Top Header */}
            <header className="sticky top-0 z-20 border-b border-[#e6e8ee] bg-white/95 px-3 py-2.5 backdrop-blur-md lg:hidden sm:px-5 dark:border-slate-800 dark:bg-[#131b2a]/95">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#22252e] transition hover:bg-[#f7f8fa] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  aria-label={t("common.openNavigationMenu")}
                >
                  <Menu size={18} />
                </button>

                <NavLink to={portalHomeHref} className="flex min-w-0 items-center gap-2.5">
                  <SynkoMark accent={logoAccent} className="h-7 w-4 shrink-0" />
                  <span className="truncate text-base font-semibold tracking-tight text-[#22252e] max-[380px]:hidden dark:text-white">
                    {activeMenuItem.current
                      ? getNavLabel(activeMenuItem.current.label, t)
                      : "SYNKO"}
                  </span>
                </NavLink>

                <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {mobileHeaderAction}
                  <ThemeToggle size="sm" />
                  <LanguageSwitcher variant="dropdown" className="hidden sm:inline-block" />
                  {notificationButton}
                </div>
              </div>
              {pageHeaderActions ? (
                <div className="mt-2.5 flex flex-col gap-2.5 border-t border-[#e6e8ee] pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-slate-800">
                  <div className="self-start">{pageHeaderActions.back}</div>
                  <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end">
                    {pageHeaderActions.actions}
                  </div>
                </div>
              ) : null}
            </header>

            {/* Desktop Floating Pill Top Bar (Figma 288:353 / 360:1063) */}
            <header className="hidden lg:block lg:shrink-0 lg:px-6 lg:pt-6 lg:pb-3">
              <div
                className={`mx-auto flex w-full items-center gap-3 ${
                  contentWidth === "reading" ? "max-w-[1304px]" : "max-w-[1440px]"
                }`}
              >
                {/* Supplier Global Search Pill (Figma 288:354) */}
                {!isHoreca ? (
                  <form
                    onSubmit={handleGlobalSearchSubmit}
                    className="relative flex h-12 w-full max-w-[420px] items-center gap-2.5 rounded-full border border-[#e6e8ee] bg-white px-[18px] shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition focus-within:border-primary/45 focus-within:ring-4 focus-within:ring-primary/10 dark:border-slate-800 dark:bg-[#131b2a]"
                  >
                    <Search className="h-[18px] w-[18px] shrink-0 text-[#5e6270] dark:text-slate-400" aria-hidden="true" />
                    <input
                      type="search"
                      value={globalSearch}
                      onChange={(e) => setGlobalSearch(e.target.value)}
                      placeholder={t(
                        "dashboard.globalSearchPlaceholder",
                        "Search orders, products, customers",
                      )}
                      className="min-w-0 flex-1 bg-transparent text-sm text-[#22252e] outline-none placeholder:text-[#5e6270] dark:text-slate-100 dark:placeholder:text-slate-400"
                    />
                  </form>
                ) : (
                  <div className="flex-1" />
                )}

                <div className="ml-auto flex shrink-0 items-center gap-3">
                  {desktopHeaderAction}
                  <LanguageSwitcher variant="compact" />
                  <ThemeToggle size="md" />
                  {notificationButton}

                  {/* Floating User Profile Pill (Figma 288:369 / 360:1083) */}
                  <div ref={userMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setIsUserMenuOpen((prev) => !prev)}
                      className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border border-[#e6e8ee] bg-white py-1.5 pl-1.5 pr-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition hover:border-primary/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-800 dark:bg-[#131b2a] dark:hover:border-slate-700"
                      aria-haspopup="menu"
                      aria-expanded={isUserMenuOpen}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                        style={{
                          backgroundColor: "var(--color-primary-tint)",
                          color: "var(--color-primary)",
                        }}
                      >
                        {initials}
                      </span>
                      <span className="flex max-w-[130px] flex-col items-start text-left">
                        <span className="w-full truncate text-sm font-semibold leading-[18px] text-[#22252e] dark:text-white">
                          {companyName || getLocalizedEmployeeRole(userName, t)}
                        </span>
                        <span className="w-full truncate text-xs leading-4 text-[#5e6270] dark:text-slate-400">
                          {getLocalizedEmployeeRole(userName, t)}
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#5e6270] transition-transform dark:text-slate-400 ${isUserMenuOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    {isUserMenuOpen ? (
                      <div
                        role="menu"
                        className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[#e6e8ee] bg-white p-1.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-[#131b2a]"
                      >
                        <div className="border-b border-[#e6e8ee] px-3 py-2.5 dark:border-slate-800">
                          <p className="truncate text-sm font-semibold text-[#22252e] dark:text-white">
                            {companyName || getLocalizedEmployeeRole(userName, t)}
                          </p>
                          <p className="truncate text-xs text-[#5e6270] dark:text-slate-400">
                            {getLocalizedEmployeeRole(userName, t)}
                          </p>
                        </div>
                        <NavLink
                          to={settingsHref}
                          role="menuitem"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#3f4451] transition hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Settings className="h-4 w-4 text-[#5e6270]" aria-hidden="true" />
                          <span>{t("nav.settings", "Settings")}</span>
                        </NavLink>
                        <a
                          href={logoutHref}
                          role="menuitem"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        >
                          <LogOut className="h-4 w-4" aria-hidden="true" />
                          <span>{t("nav.logout", "Log out")}</span>
                        </a>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Contextual Back Link + Action Buttons Row (matches Figma 323:2 Action row) */}
              {pageHeaderActions ? (
                <div
                  className={`mx-auto mt-4 flex w-full flex-wrap items-center justify-between gap-3 ${
                    contentWidth === "reading" ? "max-w-[1304px]" : "max-w-[1440px]"
                  }`}
                >
                  <div className="flex items-center gap-3">{pageHeaderActions.back}</div>
                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {pageHeaderActions.actions}
                  </div>
                </div>
              ) : null}
            </header>

            {/* Main Scrollable Viewport */}
            <main className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-24 sm:px-6 lg:px-6 lg:pt-3 lg:pb-8">
              <div
                className={`mx-auto w-full ${
                  contentWidth === "reading" ? "max-w-[1304px]" : "max-w-[1440px]"
                }`}
              >
                {children}
              </div>
            </main>

            {/* Mobile Bottom Quick Navigation Bar */}
            <nav
              aria-label={t("common.mobileNavigation")}
              className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[#e6e8ee] bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#131b2a]/95"
            >
              {mobileBottomLinks.map((item) => {
                const Icon = getIconForLabel(item.label);
                const active = isMenuItemActive(item);
                const targetHref =
                  item.submenuLinks && item.submenuLinks.length > 0
                    ? item.submenuLinks[0].href
                    : item.href;
                return (
                  <NavLink
                    key={`bottom-${item.href}`}
                    to={targetHref}
                    end={item.end}
                    className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? "text-primary"
                        : "text-[#5e6270] hover:text-[#22252e] dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <Icon size={18} className="shrink-0" />
                    <span className="max-w-full truncate">
                      {getNavLabel(item.label, t)}
                    </span>
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] font-semibold text-[#5e6270] transition hover:text-[#22252e] dark:text-slate-400"
              >
                <Menu size={18} className="shrink-0" />
                <span className="truncate">{t("nav.settings", "Menu")}</span>
              </button>
            </nav>
          </div>

          {/* Mobile Slide-Over Navigation Drawer */}
          <Dialog
            open={isMobileMenuOpen}
            onClose={setIsMobileMenuOpen}
            className="relative z-40 lg:hidden"
          >
            <DialogBackdrop className="fixed inset-0 bg-[#212633]/35 backdrop-blur-[4px]" />
            <div className="fixed inset-0 flex">
              <DialogPanel className="relative flex h-full w-[82vw] max-w-xs flex-col overflow-y-auto border-r border-[#e6e8ee] bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#131b2a]">
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e8ee] text-[#5e6270] dark:border-slate-700 dark:text-slate-300"
                  aria-label={t("common.closeNavigationMenu")}
                >
                  <X size={16} />
                </button>

                <NavLink
                  to={portalHomeHref}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mt-1 inline-flex items-center"
                >
                  <SynkoLogo accent={logoAccent} size="sm" />
                </NavLink>

                <div className="mt-5 rounded-2xl border border-[#e6e8ee] bg-[#f7f8fa] px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e6270] dark:text-slate-400">
                    {t("nav.company")}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-[#22252e] dark:text-white">
                    {companyName}
                  </p>
                  <p className="truncate text-xs text-[#5e6270] dark:text-slate-400">
                    {getLocalizedEmployeeRole(userName, t)}
                  </p>
                </div>

                <div className="mt-4 sm:hidden">
                  <LanguageSwitcher variant="pills" className="w-full justify-between" />
                </div>

                <nav className="mt-5 flex flex-1 flex-col gap-1.5">
                  {menuLinks.map((item) => {
                    const submenuLinks = item.submenuLinks ?? [];
                    const hasActiveChild = submenuLinks.some((submenuItem) =>
                      isPathWithin(submenuItem.href),
                    );
                    const showsSubmenu = submenuLinks.length > 0;
                    const itemIsActive = showsSubmenu
                      ? isMenuItemActive(item) || hasActiveChild
                      : isMenuItemActive(item);
                    const isSubmenuExpanded =
                      mobileExpandedSubmenus[item.href] ?? itemIsActive;
                    const ItemIcon = getIconForLabel(item.label);

                    return (
                      <div
                        key={`mobile-${item.href}-${item.label}`}
                        className="space-y-1"
                      >
                        <div
                          className={`flex items-center gap-1 rounded-full px-1.5 py-0.5 transition ${
                            itemIsActive
                              ? "bg-primary text-primary-content"
                              : "text-[#5e6270] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          <NavLink
                            to={showsSubmenu ? submenuLinks[0].href : item.href}
                            end={item.end}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="flex min-w-0 flex-1 items-center gap-3 rounded-full px-3 py-2 text-sm font-semibold transition"
                          >
                            <ItemIcon size={17} className="shrink-0" />
                            <span className="truncate">{getNavLabel(item.label, t)}</span>
                          </NavLink>

                          {showsSubmenu ? (
                            <button
                              type="button"
                              onClick={() =>
                                setMobileExpandedSubmenus((current) => ({
                                  ...current,
                                  [item.href]: !isSubmenuExpanded,
                                }))
                              }
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                                itemIsActive
                                  ? "text-primary-content/90 hover:bg-white/15"
                                  : "text-[#5e6270] hover:bg-[#eef1f6]"
                              }`}
                              aria-label={`${isSubmenuExpanded ? t("common.collapse") : t("common.expand")} ${getNavLabel(item.label, t)}`}
                              aria-expanded={isSubmenuExpanded}
                            >
                              {isSubmenuExpanded ? (
                                <ChevronDown size={15} />
                              ) : (
                                <ChevronRight size={15} />
                              )}
                            </button>
                          ) : null}
                        </div>

                        {showsSubmenu && isSubmenuExpanded ? (
                          <div className="ml-4 flex flex-col gap-0.5 border-l-2 border-[#e6e8ee] pl-3 dark:border-slate-700">
                            {submenuLinks.map((submenuItem) => {
                              const SubmenuIcon = getIconForLabel(submenuItem.label);
                              return (
                                <NavLink
                                  key={`mobile-${submenuItem.href}-${submenuItem.label}`}
                                  to={submenuItem.href}
                                  onClick={() => setIsMobileMenuOpen(false)}
                                  className={({ isActive }) =>
                                    `flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                      isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-[#5e6270] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-400"
                                    }`
                                  }
                                >
                                  <SubmenuIcon size={14} className="shrink-0" />
                                  <span className="truncate">
                                    {getNavLabel(submenuItem.label, t)}
                                  </span>
                                </NavLink>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </nav>

                <a
                  href={logoutHref}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#e6e8ee] px-4 py-2.5 text-sm font-semibold text-[#3f4451] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-200"
                >
                  <LogOut size={16} />
                  {t("nav.logout")}
                </a>
              </DialogPanel>
            </div>
          </Dialog>

          {/* Notification Drawer */}
          <NotificationDrawer
            open={isNotificationsOpen}
            onClose={setIsNotificationsOpen}
            notifications={displayNotifications}
            onMarkAllRead={notifCenter.markAllRead}
            onOpenOrder={notifCenter.openOrder}
            isConnected={notifCenter.isConnected}
          />

          {/* Live WebSocket Notification Toasts */}
          <NotificationToastContainer
            toasts={notifCenter.activeToasts}
            onClose={notifCenter.dismissToast}
            onOpenOrder={notifCenter.openOrder}
          />
        </div>
      </DashboardHeaderActionsContext.Provider>
    </DashboardContentWidthContext.Provider>
  );
}
