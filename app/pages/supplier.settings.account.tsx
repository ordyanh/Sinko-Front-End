import { useMemo, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { Check, Globe, KeyRound, LogOut, X } from "lucide-react";
import Input from "~/shared/ui/form/input";
import Select from "~/shared/ui/form/select";
import Button from "~/shared/ui/button";
import { useToast } from "~/shared/ui/toast";
import { DashboardPageContent, SettingsTabs } from "~/shared/ui";
import { signOut } from "~/shared/lib/indexed-db";
import { changePassword, logoutUser, updateCompanyLanguage } from "~/shared/api";
import { getResource, useTranslation, type Language } from "~/shared/lib/i18n";

const languageOptions = [
  { value: "ru", label: "Русский" },
  { value: "hy", label: "Հայերեն" },
  { value: "en", label: "English" },
];

const initialPasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const strengthColor = [
  "bg-[#ef4444]",
  "bg-[#ef4444]",
  "bg-[#f59e0b]",
  "bg-[#15803d]",
];

export default function SupplierAccountPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const accountType = location.pathname.startsWith("/horeca") ? "horeca" : "supplier";
  const { showToast } = useToast();
  const { language, setLanguage, t } = useTranslation();

  const [passwordForm, setPasswordForm] = useState(initialPasswordForm);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const passwordRules = useMemo(
    () => [
      { key: "length", label: t("settings.ruleLength"), test: (v: string) => v.length >= 8 },
      {
        key: "upper",
        label: t("settings.ruleUpper"),
        test: (v: string) => /[A-Z]/.test(v),
      },
      { key: "number", label: t("settings.ruleNumber"), test: (v: string) => /\d/.test(v) },
    ],
    [t],
  );

  const strengthCopy = useMemo(
    () => [
      t("settings.strengthTooWeak"),
      t("settings.strengthWeak"),
      t("settings.strengthFair"),
      t("settings.strengthStrong"),
    ],
    [t],
  );

  const passedRules = useMemo(
    () => passwordRules.filter((rule) => rule.test(passwordForm.newPassword)),
    [passwordForm.newPassword, passwordRules],
  );
  const strengthScore = passwordForm.newPassword ? passedRules.length : -1;

  function handlePasswordFieldChange(field: keyof typeof passwordForm) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setPasswordForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };
  }

  async function handleSavePassword() {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      showToast({
        title: t("common.required"),
        description: t("common.required"),
        variant: "error",
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast({
        title: t("settings.passwordsDoNotMatch"),
        description: t("settings.passwordsDoNotMatch"),
        variant: "error",
      });
      return;
    }

    setIsSavingPassword(true);

    try {
      await changePassword({
        oldPassword: passwordForm.currentPassword,
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm(initialPasswordForm);
      showToast({
        title: t("settings.changePassword"),
        description: t("settings.passwordUpdatedSuccess"),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("settings.changePassword"),
        description: error instanceof Error ? error.message : t("settings.passwordUpdatedFailed"),
        variant: "error",
      });
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleLanguageChange(nextValue: string | string[]) {
    const value = (Array.isArray(nextValue) ? (nextValue[0] ?? "hy") : nextValue) as Language;
    setLanguage(value);
    try {
      await updateCompanyLanguage({ language: value });
    } catch {
      // Backend fallback
    }
    const nextRes = getResource(value);
    showToast({
      title: nextRes.settings.languageUpdatedTitle,
      description: nextRes.settings.languageUpdatedDesc,
      variant: "success",
    });
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch {
      // Backend offline fallback
    }
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <DashboardPageContent className="pb-10">
      <div className="space-y-6">
        <header className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {t("settings.account")}
          </p>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {t("settings.title")}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[#5e6270]">
            {t("settings.subtitle")}
          </p>
        </header>

        <SettingsTabs accountType={accountType} />

        <div
          className={
            accountType === "horeca"
              ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_420px]"
              : "space-y-6"
          }
        >
          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary/10 text-primary">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                  {t("settings.changePassword")}
                </h2>
                <p className="mt-0.5 text-[13px] text-[#5e6270]">
                  {t("settings.changePasswordSubtitle")}
                </p>
              </div>
            </div>

            <div className={`mt-6 space-y-4 ${accountType === "horeca" ? "" : "max-w-md"}`}>
              <Input
                id="currentPassword"
                type="password"
                label={t("settings.currentPassword")}
                placeholder="••••••••"
                value={passwordForm.currentPassword}
                onChange={handlePasswordFieldChange("currentPassword")}
                disabled={isSavingPassword}
              />
              <div>
                <Input
                  id="newPassword"
                  type="password"
                  label={t("settings.newPassword")}
                  placeholder="••••••••"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFieldChange("newPassword")}
                  disabled={isSavingPassword}
                />

                <div className="mt-3 space-y-2.5">
                  <div className="flex h-1.5 gap-1.5 overflow-hidden rounded-full bg-[#eef0f5]">
                    {passwordRules.map((rule, index) => (
                      <span
                        key={rule.key}
                        className={`flex-1 rounded-full transition-colors duration-300 ${
                          index <= strengthScore
                            ? strengthColor[strengthScore]
                            : "bg-[#eef0f5]"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <p
                      className={`text-xs font-semibold ${
                        strengthScore < 0
                          ? "text-[#8a8f9e]"
                          : strengthScore === passwordRules.length
                            ? "text-[#15803d]"
                            : "text-[#5e6270]"
                      }`}
                    >
                      {strengthScore < 0
                        ? t("settings.passwordStrength")
                        : strengthCopy[strengthScore]}
                    </p>
                    {passwordRules.map((rule) => {
                      const isMet = passedRules.some((r) => r.key === rule.key);
                      return (
                        <span
                          key={rule.key}
                          className={`inline-flex items-center gap-1 text-xs ${
                            isMet ? "text-[#15803d]" : "text-[#8a8f9e]"
                          }`}
                        >
                          {isMet ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {rule.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              <Input
                id="confirmPassword"
                type="password"
                label={t("settings.confirmPassword")}
                placeholder="••••••••"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordFieldChange("confirmPassword")}
                disabled={isSavingPassword}
              />

              <Button
                type="button"
                className="w-auto!"
                onClick={handleSavePassword}
                loading={isSavingPassword}
              >
                {t("settings.savePassword")}
              </Button>
            </div>
          </section>

          <div className="space-y-6">
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-primary/10 text-primary">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                    {t("settings.language")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#5e6270]">
                    {t("settings.languageSubtitle")}
                  </p>
                </div>
              </div>

              <div className={`mt-6 ${accountType === "horeca" ? "" : "max-w-xs"}`}>
                <Select value={language} onValueChange={handleLanguageChange}>
                  {languageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#fecaca] bg-[#fef3f2] p-6 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#fee2e2] text-[#dc2626]">
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                    {t("settings.logoutSection")}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#5e6270]">
                    {t("settings.logoutSubtitle")}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="danger"
                className="mt-5 w-auto!"
                onClick={() => void handleLogout()}
              >
                {t("settings.logoutButton")}
              </Button>
            </section>
          </div>
        </div>
      </div>
    </DashboardPageContent>
  );
}
