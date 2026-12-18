import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, KeyRound, RotateCcw, TriangleAlert } from "lucide-react";
import Input from "~/shared/ui/form/input";
import Button from "~/shared/ui/button";
import Modal from "~/shared/ui/modal";
import { useNavigate } from "react-router";
import {
  dashboardPathFor,
  getLoggedInUser,
  resetDatabase,
  signInWithSeedUser,
} from "~/shared/lib/indexed-db";
import { useToast } from "~/shared/ui/toast";
import { LanguageSwitcher, SynkoLogo, ThemeToggle } from "~/shared/ui";
import { useTranslation } from "~/shared/lib/i18n";

export default function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResettingData, setIsResettingData] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const identifier = String(formData.get("identifier") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!identifier || !password) {
      setError(t("common.required"));
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await signInWithSeedUser(identifier, password);

      if (!user) {
        setError(t("auth.checkCredentials"));
        return;
      }

      navigate(dashboardPathFor(user.role));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : t("auth.checkCredentials");
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetData() {
    setError(null);
    setIsResettingData(true);

    try {
      await resetDatabase();
      setIsConfirmingReset(false);
      showToast({
        title: t("auth.dataResetSuccessTitle"),
        description: t("auth.dataResetSuccessDesc"),
        variant: "success",
      });
    } catch {
      showToast({
        title: t("auth.dataResetFailedTitle"),
        description: t("auth.dataResetFailedDesc"),
        variant: "error",
      });
    } finally {
      setIsResettingData(false);
    }
  }

  function handleForgotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = recoveryEmail.trim();
    if (!trimmedEmail) return;
    setIsForgotModalOpen(false);
    setRecoveryEmail("");
    showToast({
      title: t("settings.emailVerificationSent"),
      description: t("settings.emailVerificationSentDesc", { email: trimmedEmail }),
      variant: "success",
    });
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f7f8fa] px-4 py-10 text-[#22252e] dark:bg-[#0b0f17] dark:text-slate-100">
      <div className="mx-auto w-full max-w-[520px]">
        {/* Centered SYNKO Logo (Figma 113:1371) */}
        <div className="mb-7 flex justify-center">
          <a href="/" className="inline-flex items-center">
            <SynkoLogo accent="mono" size="md" />
          </a>
        </div>

        {/* Top Bar: ← Home | Theme + Language */}
        <div className="mb-4 flex items-center justify-between gap-3">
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

        {/* Login Card (Figma 113:1397) */}
        <div className="w-full rounded-[36px] border border-[#e6e8ee] bg-white p-7 shadow-[0_16px_44px_rgba(15,23,42,0.08)] sm:p-10 dark:border-slate-800 dark:bg-[#131b2a]">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#22252e] dark:text-slate-300">
            {t("auth.loginEyebrow")}
          </p>
          <h1 className="mt-3 text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] dark:text-white">
            {t("auth.loginTitle")}
          </h1>
          <p className="mt-1.5 text-sm leading-5 text-[#5e6270] dark:text-slate-400">
            {t("auth.loginSubtitle")}
          </p>

          <form
            className="mt-7 space-y-4.5"
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
          >
            <Input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              label={t("auth.emailOrUsername")}
              labelClassName="text-[#22252e] font-semibold"
              placeholder={t("auth.emailOrUsernamePlaceholder")}
            />

            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              label={t("auth.password")}
              labelClassName="text-[#22252e] font-semibold"
              placeholder={t("auth.passwordPlaceholder")}
            />

            {error ? (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-2xl border border-[#fecaca] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]"
              >
                <div className="flex items-start gap-2.5">
                  <TriangleAlert
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">{t("auth.signInFailed")}</p>
                    <p className="mt-0.5 text-[13px]">{error}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="pt-1">
              <Button type="submit" variant="navy" size="lg" loading={isSubmitting}>
                <span>{isSubmitting ? t("auth.loggingIn") : t("auth.logInButton")}</span>
                {!isSubmitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            </div>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(true)}
              className="cursor-pointer text-sm font-semibold text-[#22252e] transition hover:text-primary hover:underline dark:text-slate-200"
            >
              {t("auth.forgotPassword")}
            </button>
          </div>

          {/* Local Demo Data Reset */}
          <div className="mt-6 border-t border-[#e6e8ee] pt-4.5 dark:border-slate-800">
            {!isConfirmingReset ? (
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-[#5e6270] dark:text-slate-400">
                  {t("auth.needFreshStart")}
                </span>
                <button
                  type="button"
                  disabled={isSubmitting || isResettingData}
                  onClick={() => setIsConfirmingReset(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-[#b42318] transition hover:bg-[#fef3f2] disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("auth.resetData")}</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#fecaca] bg-[#fef3f2] p-3.5">
                <p className="text-xs font-semibold text-[#b42318]">
                  {t("auth.resetDataConfirm")}
                </p>
                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsConfirmingReset(false)}
                    disabled={isResettingData}
                    className="cursor-pointer rounded-full border border-[#e6e8ee] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa]"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="button"
                    disabled={isResettingData}
                    onClick={() => void handleResetData()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#d92d20] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#b42318] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("common.confirm")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sign up prompt (Figma 113:1432) */}
        <p className="mt-6 text-center text-sm text-[#22252e] dark:text-slate-300">
          {t("auth.newToSynko")}{" "}
          <a
            className="font-semibold text-[#22252e] underline underline-offset-4 transition hover:text-primary dark:text-white"
            href="/register"
          >
            {t("auth.createAccount")}
          </a>
        </p>
      </div>

      {/* Password Recovery Modal */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title={t("auth.forgotPassword")}
        description={t("auth.forgotPasswordDesc")}
        size="sm"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <Input
            id="recovery-email"
            type="email"
            autoComplete="email"
            required
            value={recoveryEmail}
            onChange={(e) => setRecoveryEmail(e.target.value)}
            label={t("auth.email")}
            placeholder="chef@restaurant.am"
          />
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-auto"
              onClick={() => setIsForgotModalOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" variant="navy" size="sm" className="w-auto">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>{t("auth.sendRecoveryCode")}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
