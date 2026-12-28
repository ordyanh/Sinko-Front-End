import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Check,
  Clock3,
  Filter,
  Inbox,
  LayoutGrid,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Users,
  Gift,
  ShoppingCart,
} from "lucide-react";
import type { Route } from "./+types/_index";
import { dashboardPathFor, getLoggedInUser } from "~/shared/lib/indexed-db";
import { LanguageSwitcher, SynkoLogo, ThemeToggle } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";
import { useTheme } from "~/shared/lib/theme";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "SYNKO — Connect your HoReCa with trusted suppliers" },
    {
      name: "description",
      content:
        "Synko is the procurement platform for restaurants, cafes, and hotels across Yerevan. Source fresh produce, beverages, packaging, and more — all in one place.",
    },
  ];
}

export default function Home() {
  const navigate = useNavigate();
  const { t, language, setLanguage } = useTranslation();
  const { toggleTheme } = useTheme();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let isActive = true;

    void getLoggedInUser().then((user) => {
      if (isActive && user) {
        navigate(dashboardPathFor(user.role), { replace: true });
      }
    });

    return () => {
      isActive = false;
    };
  }, [navigate]);

  const howItWorksSteps = [
    {
      num: 1,
      title: t("landing.step1Title", "Browse verified suppliers"),
      description: t(
        "landing.step1Desc",
        "Search 1,500+ items across dairy, meats, produce, coffee, bar supplies and cleaning goods, from suppliers you can trust.",
      ),
      pillLabel: t("dashboard.browseSuppliers", "Browse suppliers"),
      highlightBadge: t("landing.step1Badge", "Pepsi · Verified"),
      footerStat: t("landing.step1Stat", "80+ verified suppliers"),
      metricChip: "+80",
      icons: [Search, Filter, ShieldCheck],
    },
    {
      num: 2,
      title: t("landing.step2Title", "Place orders in a few clicks"),
      description: t(
        "landing.step2Desc",
        "Build a consolidated cart across multiple suppliers, pick your delivery address, and submit procurement orders in seconds.",
      ),
      pillLabel: t("nav.cart", "Procurement Cart"),
      highlightBadge: t("landing.step2Badge", "Pepsi 1.5L × 8 · 7,200 AMD"),
      footerStat: t("landing.step2Stat", "Consolidated checkout"),
      metricChip: t("landing.step2Chip"),
      icons: [ShoppingCart, Store, Clock3],
    },
    {
      num: 3,
      title: t("landing.step3Title", "Suppliers confirm and deliver"),
      description: t(
        "landing.step3Desc",
        "Track every stage from price offer review to preparation, dispatch, and doorstep delivery across Yerevan.",
      ),
      pillLabel: t("nav.orders", "Order tracking"),
      highlightBadge: t("landing.step3Badge", "On the way · 08:00–12:00"),
      footerStat: t("landing.step3Stat", "Real-time status updates"),
      metricChip: "24/7",
      icons: [Truck, ShieldCheck, Clock3],
    },
    {
      num: 4,
      title: t("landing.step4Title", "Give your team access"),
      description: t(
        "landing.step4Desc",
        "Add chefs, purchasing managers, and warehouse staff with tailored permissions and full activity transparency.",
      ),
      pillLabel: t("nav.employees", "Team access"),
      highlightBadge: t("landing.step4Badge", "Role-based permissions"),
      footerStat: t("landing.step4Stat", "Activity log included"),
      metricChip: t("landing.step4Chip"),
      icons: [Users, ShieldCheck, LayoutGrid],
    },
    {
      num: 5,
      title: t("landing.step5Title", "Get supplier promotions"),
      description: t(
        "landing.step5Desc",
        "Unlock exclusive wholesale discounts, seasonal campaigns, Buy X Get Y rewards, and personalized partner pricing.",
      ),
      pillLabel: t("nav.promotions", "Promotions"),
      highlightBadge: t("landing.step5Badge", "Buy X, Get Y · Free reward"),
      footerStat: t("landing.step5Stat", "Direct wholesale deals"),
      metricChip: t("landing.step5Chip"),
      icons: [Gift, Sparkles, TrendingUp],
    },
  ];

  const currentStep = howItWorksSteps[activeStep] ?? howItWorksSteps[0];

  return (
    <main className="min-h-dvh bg-[#f2f3f6] text-[#22252e] dark:bg-[#071938] dark:text-slate-100">
      {/* =====================================================================
          Section 1: Hero Panel (Figma 113:2 / 113:3)
         ===================================================================== */}
      <section className="px-3 py-3 sm:px-6 sm:py-6">
        <div className="relative mx-auto max-w-[1392px] overflow-hidden rounded-[32px] bg-white px-5 pb-8 pt-6 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:px-10 sm:pt-7 lg:px-12 lg:pb-10 dark:border dark:border-slate-800 dark:bg-[#131b2a]">
          {/* Top Navigation Bar */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <a
              href="/"
              className="inline-flex items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              <SynkoLogo accent="blue" size="lg" />
            </a>

            <div className="flex items-center gap-2.5">
              <ThemeToggle size="sm" surface="muted" />
              <LanguageSwitcher surface="muted" />
              <a
                href="/login"
                className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#e3e6ec] bg-white px-6 py-2 text-sm font-semibold text-[#22252e] transition hover:border-[#22252e]/30 hover:bg-[#f5f7fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                {t("nav.logIn")}
              </a>
            </div>
          </header>

          {/* Decorative floating sparkles & arrow accents on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[96px] top-[324px] hidden h-10 w-10 items-center justify-center rounded-full border border-[#e3e6ec] bg-white text-[#2563eb] shadow-2xs xl:flex dark:border-slate-700 dark:bg-slate-800"
          >
            <Sparkles className="h-[17px] w-[17px]" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[150px] top-[395px] hidden h-8 w-8 items-center justify-center rounded-full border border-[#22252e] bg-white text-[#22252e] xl:flex dark:border-slate-500 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowDownRight className="h-3.5 w-3.5" />
          </div>

          {/* Centered Hero Headline + Subtitle + Stacked Role CTAs */}
          <div className="mx-auto mt-10 flex max-w-[900px] flex-col items-center text-center sm:mt-14 lg:mt-[72px]">
            <h1 className="text-[clamp(2.25rem,1.4rem+3.4vw,4.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[#22252e] dark:text-white">
              {t("landing.heroTitle1")} {t("landing.heroTitleHighlight")}{" "}
              {t("landing.heroTitle2")}
            </h1>
            <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-[#5e6270] sm:text-[17px] dark:text-slate-400">
              {t("landing.heroDescription")}
            </p>

            {/* Stacked Equal-Weight Role CTAs (Figma 271:209 & 271:244) */}
            <div className="mt-9 flex w-full max-w-[340px] flex-col gap-2.5 sm:mt-12">
              <a
                href="/register-horeca"
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#e3e6ec] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition-all duration-200 hover:border-[#cc3f69] hover:bg-[#cc3f69] hover:text-white active:bg-[#b83259] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e85d86] dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:border-[#e85d86] dark:hover:bg-[#e85d86]"
              >
                <Store
                  className="h-[17px] w-[17px] shrink-0 text-[#e85d86] transition-colors group-hover:text-white"
                  aria-hidden="true"
                />
                <span>{t("landing.registerHorecaBtn")}</span>
              </a>

              <a
                href="/register-supplier"
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#e3e6ec] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#22252e] shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition-all duration-200 hover:border-[#2563eb] hover:bg-[#2563eb] hover:text-white active:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:border-[#2563eb] dark:hover:bg-[#2563eb]"
              >
                <Truck
                  className="h-[17px] w-[17px] shrink-0 text-[#2563eb] transition-colors group-hover:text-white"
                  aria-hidden="true"
                />
                <span>{t("landing.registerSupplierBtn")}</span>
              </a>
            </div>
          </div>

          {/* Bottom 5-Tile Bento Visual Showcase (Figma 113:44..113:225) */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-5 xl:grid-cols-[260px_170px_minmax(0,1fr)_170px_236px] xl:items-end xl:gap-5">
            {/* Tile 1: Mission with Wave Pattern */}
            <div className="relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[36px] bg-[#eef1f6] p-6 xl:h-[440px] xl:-mt-32 dark:bg-[#182234]">
              <img
                src="/images/home/wave-pattern.svg"
                alt=""
                aria-hidden="true"
                width={280}
                height={250}
                className="pointer-events-none absolute -left-2.5 -top-5 h-[240px] w-[280px] max-w-none opacity-90 dark:opacity-45"
              />
              <div className="relative z-10 flex flex-col gap-3.5">
                <div className="flex w-[112px] items-center">
                  <span className="h-[1.5px] flex-1 bg-[#22252e] dark:bg-slate-300" />
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#22252e] dark:text-slate-300" aria-hidden="true" />
                </div>
                <p className="text-[17px] font-medium leading-[1.42] text-[#22252e] dark:text-slate-100">
                  {t(
                    "landing.missionCard",
                    "Built to solve food & beverage supply chain bottlenecks in Armenia.",
                  )}
                </p>
              </div>
            </div>

            {/* Tile 2: 350+ HoReCa */}
            <div className="flex min-h-[220px] flex-col items-center justify-between rounded-[36px] bg-[#f2f3f6] px-4 py-7 text-center xl:h-[306px] dark:bg-[#182234]">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#e85d86] shadow-2xs dark:bg-slate-800">
                <Store className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="my-auto py-4">
                <p className="text-[36px] font-semibold leading-[44px] tracking-[-0.02em] text-[#22252e] tabular-nums dark:text-white">
                  350+
                </p>
                <p className="mt-2 text-xs leading-4 text-[#5e6270] dark:text-slate-400">
                  {t("landing.horecaBusinesses")}
                </p>
              </div>
              <span className="h-2" aria-hidden="true" />
            </div>

            {/* Tile 3: Order Flow Photo Card */}
            <div className="relative flex min-h-[246px] flex-col justify-between overflow-hidden rounded-[36px] bg-[#1d2230] p-6 sm:col-span-2 xl:col-span-1 xl:h-[246px]">
              <img
                src="/images/home/order-flow-bg.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#171b26]/70 via-[#171b26]/45 to-[#171b26]/80"
              />

              {/* Venue <-> Supplier Connected Row */}
              <div className="relative z-10 flex items-center gap-3">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#e85d86] text-white shadow-md">
                    <Store className="h-[22px] w-[22px]" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-[#d8dbe6]">
                    {t("landing.yourVenue", "Your venue")}
                  </span>
                </div>

                <div className="mb-5 flex flex-1 items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="h-[2px] flex-1 rounded-full bg-white/85" />
                  ))}
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-white text-[#22252e] shadow-md">
                    <Truck className="h-[22px] w-[22px]" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-[#d8dbe6]">
                    {t("common.supplier", "Supplier")}
                  </span>
                </div>
              </div>

              {/* Frosted Glass Order Preview */}
              <div className="relative z-10 mt-4 rounded-[20px] border border-white/20 bg-white/20 px-4 py-3 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-white">
                  <span className="truncate">Pepsi 1.5{t("products.unitLiterShort")} × 8</span>
                  <span className="shrink-0 tabular-nums">7,200 {t("common.amd", "AMD")}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-white/80">
                  <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {t("landing.orderConfirmedNote", "Order confirmed · Delivery tomorrow")}
                  </span>
                </div>
              </div>
            </div>

            {/* Tile 4: 80+ Suppliers */}
            <div className="flex min-h-[220px] flex-col items-center justify-between rounded-[36px] bg-[#eef1f6] px-4 py-7 text-center xl:h-[306px] dark:bg-[#182234]">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#2563eb] shadow-2xs dark:bg-slate-800">
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="my-auto py-4">
                <p className="text-[36px] font-semibold leading-[44px] tracking-[-0.02em] text-[#22252e] tabular-nums dark:text-white">
                  80+
                </p>
                <p className="mt-2 text-xs leading-4 text-[#5e6270] dark:text-slate-400">
                  {t("landing.verifiedSuppliers")}
                </p>
              </div>
              <span className="h-2" aria-hidden="true" />
            </div>

            {/* Tile 5: Union Photo + Floating Analytics Badges */}
            <div className="relative flex flex-col items-center justify-end xl:-mt-28 xl:h-[420px]">
              {/* Floating micro badges above figure-8 photo on xl */}
              <div
                aria-hidden="true"
                className="mb-4 hidden w-full items-center justify-between px-1 xl:flex"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e3e6ec] bg-white text-[#2563eb] shadow-xs dark:border-slate-700 dark:bg-slate-800">
                  <Inbox className="h-[18px] w-[18px]" />
                </span>
                <span className="-mt-8 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-md">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <span className="-mt-16 flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#22252e] text-white shadow-md dark:bg-slate-700">
                  <LayoutGrid className="h-4 w-4" />
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e3e6ec] bg-white text-[#2563eb] shadow-xs dark:border-slate-700 dark:bg-slate-800">
                  <BarChart3 className="h-[18px] w-[18px]" />
                </span>
              </div>

              <div className="relative h-[260px] w-full max-w-[230px] overflow-hidden rounded-[36px] xl:h-[306px]">
                <img
                  src="/images/home/hero-union.png"
                  alt=""
                  aria-hidden="true"
                  width={230}
                  height={306}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Section 2: Stats / Value Statement (Figma 113:230)
         ===================================================================== */}
      <section className="bg-white px-5 py-20 sm:px-10 lg:px-[112px] lg:py-28 dark:bg-[#0c2146]">
        <div className="mx-auto max-w-[1216px]">
          <div className="max-w-[780px]">
            <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#1d4ed8] dark:text-blue-400">
              {t("landing.whyChooseEyebrow", "WHY HOSPITALITY LEADERS CHOOSE SYNKO")}
            </p>
            <h2 className="mt-4 text-[26px] font-normal leading-[1.36] tracking-[-0.01em] text-[#22252e] sm:text-[34px] dark:text-white">
              {t("landing.featuresSubtitle")}
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-8 lg:grid-cols-4 lg:gap-10">
            {[
              { value: "80+", label: t("landing.verifiedSuppliers"), primary: true },
              { value: "350+", label: t("landing.horecaBusinesses"), primary: false },
              { value: "1,500+", label: t("landing.productsCount"), primary: false },
              { value: "24/7", label: t("landing.support247"), primary: false },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <p className="text-[clamp(2.5rem,1.6rem+3.2vw,5rem)] font-medium leading-[1.05] tracking-[-0.04em] text-[#22252e] tabular-nums dark:text-white">
                  {stat.value}
                </p>
                <p className="mt-2 text-[15px] text-[#5e6270] dark:text-slate-400">
                  {stat.label}
                </p>
                <div
                  className={`mt-7 w-full ${
                    stat.primary
                      ? "h-[2px] bg-[#22252e] dark:bg-white"
                      : "h-px bg-[#e3e6ec] dark:bg-slate-800"
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          Section 3: How Synko Works (Figma 113:257)
         ===================================================================== */}
      <section
        id="how-it-works"
        className="bg-white px-5 pb-24 pt-6 sm:px-10 lg:px-[112px] lg:pb-[120px] dark:bg-[#0c2146]"
      >
        <div className="mx-auto max-w-[1216px]">
          <h2 className="text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[#22252e] sm:text-[40px] dark:text-white">
            {t("landing.howItWorksTitle", "How Synko works")}
          </h2>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,580px)_minmax(0,1fr)] lg:gap-10">
            {/* Overlapping Pill-Rounded Accordion Stack (Figma 272:399) */}
            <div className="flex flex-col">
              {howItWorksSteps.map((step, index) => {
                const isOpen = index === activeStep;
                return (
                  <div
                    key={step.num}
                    className={`relative overflow-hidden rounded-[32px] sm:rounded-[38px] transition-all duration-200 ${
                      index > 0 ? "-mt-3" : ""
                    } ${
                      isOpen
                        ? "z-10 bg-[#f5f7fa] dark:bg-[#182234]"
                        : "border border-[#e3e6ec] bg-white hover:bg-[#fafbfd] dark:border-slate-800 dark:bg-[#131b2a] dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveStep(index)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center gap-5 px-6 py-6 text-left sm:px-9 sm:py-7"
                    >
                      <span
                        className={`text-xl font-normal tabular-nums ${
                          isOpen
                            ? "text-[#22252e] dark:text-white"
                            : "text-[#5e6270] dark:text-slate-400"
                        }`}
                      >
                        {step.num}
                      </span>
                      <span className="flex-1 text-lg font-normal tracking-[-0.01em] text-[#22252e] sm:text-[22px] sm:leading-[30px] dark:text-white">
                        {step.title}
                      </span>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-[#22252e] dark:text-slate-200">
                        {isOpen ? <Minus className="h-[18px] w-[18px]" /> : <Plus className="h-[18px] w-[18px]" />}
                      </span>
                    </button>

                    {isOpen ? (
                      <div className="px-6 pb-8 pt-6 sm:px-9 sm:pt-12">
                        <p className="max-w-[490px] text-[15px] leading-6 text-[#22252e] dark:text-slate-200">
                          {step.description}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Dark Navy Dynamic Illustration Card (Figma 341:1361) */}
            <div className="relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[44px] bg-[#1d2230] p-8 sm:p-10 lg:min-h-[534px]">
              {/* Soft Blue Radial Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-[360px] w-[360px] rounded-full bg-[#2563eb]/40 blur-[90px]"
              />
              {/* Subtle Architectural Hairline Grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)",
                  backgroundSize: "120px 120px",
                }}
              />

              {/* Top Frosted Glass Widget */}
              <div className="relative z-10 mx-auto mt-6 w-full max-w-[300px] rounded-[32px] border border-white/20 bg-black/30 p-6 backdrop-blur-md">
                <span className="inline-flex items-center rounded-full bg-[#eef2f8] px-4 py-2 text-sm font-medium text-[#1d2230]">
                  {currentStep.pillLabel}
                </span>

                <div className="mt-5 flex items-center">
                  {currentStep.icons.map((IconComp, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1d2230] bg-[#dce8ff] text-[#1d2230] ${
                        idx > 0 ? "-ml-2.5" : ""
                      }`}
                    >
                      <IconComp className="h-5 w-5" aria-hidden="true" />
                    </span>
                  ))}
                  <span className="-ml-2.5 inline-flex h-12 min-w-12 items-center justify-center rounded-full border-2 border-[#1d2230] bg-[#a9c7ff] px-3 text-sm font-semibold text-[#1d2230]">
                    {currentStep.metricChip}
                  </span>
                </div>
              </div>

              {/* Lower Stacked Status Pill + Verified Footnote */}
              <div className="relative z-10 mx-auto mt-10 w-full max-w-[340px]">
                <div className="relative flex min-h-[116px] items-center justify-between rounded-[32px] border border-white/10 bg-black/30 px-6 py-5 backdrop-blur-sm">
                  <span className="-ml-10 inline-flex items-center rounded-full bg-[#a9c7ff] px-4 py-2 text-sm font-medium text-[#1d2230] shadow-lg sm:-ml-12">
                    {currentStep.highlightBadge}
                  </span>
                  <ShieldCheck className="h-6 w-6 shrink-0 text-[#a9c7ff]" aria-hidden="true" />
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 text-[13px] font-medium text-white/85">
                  <Check className="h-3.5 w-3.5 text-[#a9c7ff]" aria-hidden="true" />
                  <span>{currentStep.footerStat}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Section 4: Closing CTA + Footer (Figma 113:334)
         ===================================================================== */}
      <footer className="bg-[#1d2230] px-5 pb-12 pt-20 text-white sm:px-10 lg:px-[112px] lg:pt-28">
        <div className="mx-auto max-w-[1216px]">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-[760px]">
              <h2 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-white sm:text-[48px] lg:text-[52px]">
                {t("landing.ctaTitle")}
              </h2>
              <p className="mt-5 text-base leading-7 text-white/70 sm:text-[17px]">
                {t("landing.ctaSubtitle")}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                {[
                  t("landing.verifiedSuppliers"),
                  `1,500+ ${t("landing.productsCount")}`,
                  `24/7 ${t("landing.support247")}`,
                ].map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-[13px] font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5 text-[#a9c7ff]" aria-hidden="true" />
                    <span>{chip}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-[260px]">
              <a
                href="/register"
                className="inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full bg-[#e85d86] px-6 py-4 text-base font-bold text-white shadow-lg transition hover:bg-[#d94c77] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e85d86]"
              >
                <span>{t("landing.ctaRegisterBtn")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/login"
                className="inline-flex min-h-[58px] w-full items-center justify-center rounded-full bg-white px-6 py-4 text-base font-bold text-[#22252e] transition hover:bg-[#f2f3f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:border dark:border-slate-700"
              >
                {t("nav.logIn")}
              </a>
            </div>
          </div>

          <div className="my-16 h-px w-full bg-white/15 lg:my-20" />

          <div className="flex flex-col justify-between gap-12 md:flex-row">
            <div>
              <SynkoLogo inverted accent="blue" size="md" />
              <p className="mt-3 text-sm text-white/60">{t("landing.badge")}</p>
            </div>

            <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16">
              <div className="flex flex-col gap-3.5 text-sm">
                <p className="text-[15px] font-semibold text-white">
                  {t("landing.footerPlatform", "Platform")}
                </p>
                <a href="/register-horeca" className="text-white/60 transition hover:text-white">
                  {t("landing.forHoreca", "For HoReCa")}
                </a>
                <a href="/register-supplier" className="text-white/60 transition hover:text-white">
                  {t("landing.forSuppliers", "For Suppliers")}
                </a>
                <a href="/register" className="text-white/60 transition hover:text-white">
                  {t("landing.categories", "Categories")}
                </a>
                <a href="#how-it-works" className="text-white/60 transition hover:text-white">
                  {t("landing.howItWorksTitle", "How Synko works")}
                </a>
              </div>

              <div className="flex flex-col gap-3.5 text-sm">
                <p className="text-[15px] font-semibold text-white">
                  {t("nav.account", "Account")}
                </p>
                <a href="/login" className="text-white/60 transition hover:text-white">
                  {t("nav.logIn")}
                </a>
                <a href="/register-horeca" className="text-white/60 transition hover:text-white">
                  {t("landing.registerHorecaBtn")}
                </a>
                <a href="/register-supplier" className="text-white/60 transition hover:text-white">
                  {t("landing.registerSupplierBtn")}
                </a>
              </div>

              <div className="flex flex-col gap-3.5 text-sm">
                <p className="text-[15px] font-semibold text-white">
                  {t("settings.preferences", "Preferences")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const order = ["hy", "ru", "en"] as const;
                    const next = order[(order.indexOf(language) + 1) % order.length];
                    setLanguage(next);
                  }}
                  className="cursor-pointer text-left text-white/60 transition hover:text-white"
                >
                  {t("settings.language", "Language")}: {language.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="cursor-pointer text-left text-white/60 transition hover:text-white"
                >
                  {t("common.toggleTheme", "Dark mode")}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-14 text-[13px] text-white/45">
            © 2026 SYNKO. {t("landing.allRightsReserved", "All rights reserved.")}
          </p>
        </div>
      </footer>
    </main>
  );
}
