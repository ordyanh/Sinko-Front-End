import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Store } from "lucide-react";
import { LanguageSwitcher, SynkoLogo, ThemeToggle } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

export default function RegisterChoicePage() {
  const { t } = useTranslation();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f7f8fa] px-4 py-10 text-[#22252e] sm:px-6 dark:bg-[#0b0f17] dark:text-slate-100">
      <div className="mx-auto w-full max-w-[960px]">
        {/* Centered SYNKO Logo */}
        <div className="mb-7 flex justify-center">
          <a href="/" className="inline-flex items-center">
            <SynkoLogo accent="blue" size="md" />
          </a>
        </div>

        {/* Top Bar */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#22252e] transition hover:text-primary dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t("common.backToHome")}</span>
          </a>

          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" />
            <LanguageSwitcher />
          </div>
        </div>

        {/* Header (Figma 549:6358) */}
        <div className="text-center">
          <span className="inline-flex rounded-full bg-[#fff3f6] px-4 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#b83259]">
            {t("auth.registerTitle")}
          </span>
          <h1 className="mt-3 text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] sm:text-[32px] dark:text-white">
            {t("auth.chooseAccountType")}
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-6 text-[#5e6270] dark:text-slate-400">
            {t("auth.chooseAccountTypeSubtitle")}
          </p>
        </div>

        {/* 2 Role Cards (Figma 549:6358) */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* HoReCa Card (Rose Theme) */}
          <div className="flex flex-col justify-between rounded-[36px] border border-[#fbd0dd] bg-white p-8 shadow-[0_16px_44px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:border-[#e85d86] hover:shadow-[0_20px_48px_rgba(232,93,134,0.12)] sm:p-9 dark:border-rose-500/30 dark:bg-[#131b2a]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#fff3f6] text-[#e85d86]">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-[#fff3f6] px-3.5 py-1 text-xs font-semibold text-[#b83259]">
                  {t("auth.horecaBadge")}
                </span>
              </div>

              <h2 className="mt-6 text-xl font-semibold text-[#22252e] dark:text-white">
                {t("auth.horecaTitle")}
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-[#5e6270] dark:text-slate-400">
                {t("auth.horecaDesc")}
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#3f4451] dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#b83259]" />
                  <span>{t("auth.horecaFeature1")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#b83259]" />
                  <span>{t("auth.horecaFeature2")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#b83259]" />
                  <span>{t("auth.horecaFeature3")}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-2">
              <a
                href="/register-horeca"
                className="group flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#e85d86] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#d94c77]"
              >
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                <span>{t("auth.registerAsHorecaBtn")}</span>
              </a>
            </div>
          </div>

          {/* Supplier Card (Brand Blue Theme) */}
          <div className="flex flex-col justify-between rounded-[36px] border border-[#c7dbfd] bg-white p-8 shadow-[0_16px_44px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:border-[#2563eb] hover:shadow-[0_20px_48px_rgba(37,99,235,0.12)] sm:p-9 dark:border-blue-500/30 dark:bg-[#131b2a]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#eff6ff] text-[#2563eb]">
                  <Store className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-[#eff6ff] px-3.5 py-1 text-xs font-semibold text-[#1d4ed8]">
                  {t("auth.supplierBadge")}
                </span>
              </div>

              <h2 className="mt-6 text-xl font-semibold text-[#22252e] dark:text-white">
                {t("auth.supplierTitle")}
              </h2>
              <p className="mt-2.5 text-sm leading-6 text-[#5e6270] dark:text-slate-400">
                {t("auth.supplierDesc")}
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#3f4451] dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
                  <span>{t("auth.supplierFeature1")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
                  <span>{t("auth.supplierFeature2")}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
                  <span>{t("auth.supplierFeature3")}</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-2">
              <a
                href="/register-supplier"
                className="group flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#2563eb] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1d4ed8]"
              >
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                <span>{t("auth.registerAsSupplierBtn")}</span>
              </a>
            </div>
          </div>
        </div>

        <p className="mt-7 text-center text-sm text-[#22252e] dark:text-slate-300">
          {t("auth.alreadyHaveAccount")}{" "}
          <a
            className="font-semibold text-[#22252e] underline underline-offset-4 transition hover:text-primary dark:text-white"
            href="/login"
          >
            {t("nav.logIn")}
          </a>
        </p>
      </div>
    </main>
  );
}
