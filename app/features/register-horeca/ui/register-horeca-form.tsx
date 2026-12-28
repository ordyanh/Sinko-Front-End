import { type FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  horecaActivityOptions,
  horecaSoftwareOptions,
  horecaRegistrationSchema,
  type HorecaRegistrationFormValues,
  type HorecaRegistrationValues,
} from "~/entities/horeca";
import Button from "~/shared/ui/button";
import { FieldError, Input, Select } from "~/shared/ui/form";
import RegistrationCompleteCard from "~/shared/ui/registration-complete-card";
import { LanguageSwitcher, SynkoLogo, ThemeToggle } from "~/shared/ui";
import {
  getLocalizedActivityType,
  translateValidationMessage,
  useTranslation,
} from "~/shared/lib/i18n";
import { useFetcher, useNavigate } from "react-router";

type FetcherIntent = "register" | "confirm" | "resend";

type RegisterHorecaActionResponse =
  | { ok: true; step: "verify" | "done"; message?: string }
  | { ok: false; error: string };

export default function RegisterHorecaForm() {
  const navigate = useNavigate();
  const fetcher = useFetcher<RegisterHorecaActionResponse>();
  const [verificationStep, setVerificationStep] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeIntent, setActiveIntent] = useState<FetcherIntent | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<
    HorecaRegistrationFormValues,
    undefined,
    HorecaRegistrationValues
  >({
    mode: "onBlur",
    shouldUnregister: true,
    resolver: zodResolver(horecaRegistrationSchema),
    defaultValues: {
      companyName: "",
      email: "",
      mobile: "",
      address: "",
      taxCode: "",
      password: "",
      confirmPassword: "",
      activityType: "Hotel",
      otherActivityType: "",
      softWareName: "",
    },
  });

  const selectedActivityType = watch("activityType");
  const watchedPassword = watch("password") ?? "";
  const showOtherActivityInput = selectedActivityType === "Other";
  const hasMinLength = watchedPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(watchedPassword);
  const hasNumber = /\d/.test(watchedPassword);
  const passwordScore = [
    hasMinLength,
    hasUppercase,
    hasNumber,
    watchedPassword.length >= 12,
  ].filter(Boolean).length;

  useEffect(() => {
    if (fetcher.state !== "idle") {
      return;
    }

    setActiveIntent(null);

    if (!fetcher.data) {
      return;
    }

    if (activeIntent === "confirm") {
      navigate("/login");
      return;
    }

    if (!fetcher.data.ok) {
      setSubmitError(fetcher.data.error);
      return;
    }

    if (fetcher.data.message) {
      setSuccessMessage(fetcher.data.message);
    }

    if (fetcher.data.step === "verify") {
      setVerificationStep(true);
      return;
    }

    navigate("/login");
  }, [activeIntent, fetcher.data, fetcher.state, navigate]);

  const handleRegister = (values: HorecaRegistrationValues) => {
    setSubmitError(null);
    setSuccessMessage(null);
    setActiveIntent("register");
    setRegisteredEmail(values.email.trim());

    const payload = new FormData();
    payload.set("intent", "register");
    payload.set("companyName", values.companyName);
    payload.set("email", values.email);
    payload.set("mobile", values.mobile);
    payload.set("phoneNumber", values.mobile);
    payload.set("address", values.address);
    payload.set("taxCode", values.taxCode);
    payload.set("password", values.password);
    payload.set("confirmPassword", values.confirmPassword);
    payload.set("activityType", values.activityType);
    payload.set("otherActivityType", values.otherActivityType?.trim() ?? "");
    payload.set("softWareName", values.softWareName?.trim() ?? "");

    fetcher.submit(payload, { method: "post", action: "/register-horeca" });
  };

  const handleConfirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);
    setActiveIntent("confirm");

    const payload = new FormData();
    payload.set("intent", "confirm");
    payload.set("email", registeredEmail);
    payload.set("verificationCode", verificationCode);

    fetcher.submit(payload, { method: "post", action: "/register-horeca" });
  };

  const handleResend = () => {
    const email = registeredEmail.trim();

    if (!email) {
      setSubmitError(t("settings.resendEmailRequired"));
      return;
    }

    setSubmitError(null);
    setSuccessMessage(null);
    setActiveIntent("resend");

    const payload = new FormData();
    payload.set("intent", "resend");
    payload.set("email", email);

    fetcher.submit(payload, { method: "post", action: "/register-horeca" });
  };

  const { t } = useTranslation();
  const isBusy = fetcher.state !== "idle";
  const isSubmitting = isBusy && activeIntent !== "resend";
  const isResending = isBusy && activeIntent === "resend";

  return (
    <main
      data-account-type="horeca"
      className="min-h-dvh bg-[#faf7f8] px-4 py-10 text-[#22252e] sm:px-6 dark:bg-[#0b0f17] dark:text-slate-100"
    >
      <div className="relative mx-auto w-full max-w-[680px]">
        <div className="mb-7 flex justify-center">
          <a href="/" className="inline-flex items-center">
            <SynkoLogo accent="horeca" size="md" />
          </a>
        </div>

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

        {!verificationStep ? (
          <div className="rounded-[36px] border border-[#e6e8ee] bg-white p-7 shadow-[0_16px_44px_rgba(15,23,42,0.07)] sm:p-11 dark:border-slate-800 dark:bg-[#131b2a]">
            {/* Pill Segmented Role Tabs (Figma 121:271) */}
            <div className="mb-8 grid grid-cols-2 rounded-full border border-[#e6e8ee] bg-[#f2f3f6] p-1.5 dark:border-slate-700 dark:bg-slate-800/80">
              <span className="flex min-h-[44px] items-center justify-center rounded-full bg-white py-2 text-sm font-semibold text-[#b83259] shadow-xs dark:bg-[#131b2a] dark:text-[#f9a8c0]">
                {t("auth.horecaTitle")}
              </span>
              <a
                href="/register-supplier"
                className="flex min-h-[44px] items-center justify-center rounded-full py-2 text-sm font-semibold text-[#5e6270] transition hover:text-[#22252e] dark:text-slate-400 dark:hover:text-white"
              >
                {t("auth.supplierTitle")}
              </a>
            </div>

            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#b83259] dark:text-[#f9a8c0]">
                {t("auth.horecaRegistrationEyebrow")}
              </p>
              <h1 className="mt-3 text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] dark:text-white">
                {t("auth.horecaRegistrationTitle")}
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#5e6270] dark:text-slate-400">
                {t("auth.horecaRegistrationSubtitle")}
              </p>
            </div>

            {submitError ? (
              <div className="mb-6 rounded-2xl border border-[#fecaca] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
                {translateValidationMessage(submitError, t)}
              </div>
            ) : null}

            {successMessage ? (
              <div className="mb-6 rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] px-4 py-3 text-sm text-[#15803d]">
                {translateValidationMessage(successMessage, t)}
              </div>
            ) : null}

            <form
              className="space-y-6"
              onSubmit={handleSubmit(handleRegister)}
              noValidate
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    id="companyName"
                    type="text"
                    label={t("auth.companyName")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.companyNamePlaceholder")}
                    errorMessage={errors.companyName?.message}
                    {...register("companyName")}
                    aria-invalid={errors.companyName ? "true" : "false"}
                  />
                </div>

                <div>
                  <Input
                    id="email"
                    type="email"
                    label={t("auth.email")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder="owner@restaurant.am"
                    errorMessage={errors.email?.message}
                    {...register("email")}
                    aria-invalid={errors.email ? "true" : "false"}
                  />
                </div>

                <div>
                  <Input
                    id="mobile"
                    type="tel"
                    label={t("auth.mobile")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.mobilePlaceholder")}
                    errorMessage={errors.mobile?.message}
                    {...register("mobile")}
                    aria-invalid={errors.mobile ? "true" : "false"}
                  />
                </div>

                <div className="sm:col-span-2">
                  <Input
                    id="address"
                    type="text"
                    label={t("auth.address")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.addressPlaceholder")}
                    errorMessage={errors.address?.message}
                    {...register("address")}
                    aria-invalid={errors.address ? "true" : "false"}
                  />
                </div>

                <div>
                  <Input
                    id="taxCode"
                    type="text"
                    label={t("auth.taxCode")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.taxCodePlaceholder")}
                    errorMessage={errors.taxCode?.message}
                    {...register("taxCode")}
                    aria-invalid={errors.taxCode ? "true" : "false"}
                  />
                </div>

                <div>
                  <label
                    className="mb-2 block text-sm font-semibold text-[#22252e] dark:text-slate-200"
                    htmlFor="activityType"
                  >
                    {t("auth.activityType")}
                  </label>
                  <Controller
                    control={control}
                    name="activityType"
                    render={({ field }) => (
                      <Select
                        id="activityType"
                        value={field.value}
                        onValueChange={(value) => field.onChange(String(value))}
                        error={Boolean(errors.activityType)}
                      >
                        {horecaActivityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {getLocalizedActivityType(option.value, t)}
                          </option>
                        ))}
                      </Select>
                    )}
                  />
                  <FieldError message={errors.activityType?.message} />
                </div>

                {showOtherActivityInput ? (
                  <div className="sm:col-span-2">
                    <Input
                      id="otherActivityType"
                      type="text"
                      label={t("auth.otherActivityType")}
                      labelClassName="text-[#22252e] font-semibold"
                      placeholder={t("auth.otherActivityTypePlaceholder")}
                      errorMessage={errors.otherActivityType?.message}
                      {...register("otherActivityType")}
                      aria-invalid={errors.otherActivityType ? "true" : "false"}
                    />
                  </div>
                ) : null}

                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <label
                      className="block text-sm font-semibold text-[#22252e] dark:text-slate-200"
                      htmlFor="softWareName"
                    >
                      {t("auth.accountingSoftware")}
                    </label>
                    <span className="text-xs font-medium text-[#8a8f9e] dark:text-slate-400">
                      {t("common.optional")}
                    </span>
                  </div>
                  <p
                    id="softWareName-hint"
                    className="mb-2 text-xs leading-5 text-[#5e6270] dark:text-slate-400"
                  >
                    {t("auth.accountingSoftwareHint")}
                  </p>
                  <Controller
                    control={control}
                    name="softWareName"
                    render={({ field }) => (
                      <Select
                        id="softWareName"
                        aria-describedby="softWareName-hint"
                        value={field.value ?? ""}
                        onValueChange={(value) => field.onChange(String(value))}
                        error={Boolean(errors.softWareName)}
                      >
                        <option value="">{t("auth.accountingSoftwareNone")}</option>
                        {horecaSoftwareOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  />
                  <FieldError message={errors.softWareName?.message} />
                </div>

                <div>
                  <Input
                    id="password"
                    type="password"
                    label={t("auth.password")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.passwordPlaceholder")}
                    errorMessage={errors.password?.message}
                    {...register("password")}
                    aria-invalid={errors.password ? "true" : "false"}
                  />
                  {watchedPassword.length > 0 ? (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex gap-1.5" aria-hidden="true">
                        {[1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              bar <= passwordScore
                                ? passwordScore >= 3
                                  ? "bg-[#15803d]"
                                  : "bg-[#f59e0b]"
                                : "bg-[#e6e8ee]"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium">
                        <span className={hasMinLength ? "text-[#15803d]" : "text-[#5e6270]"}>
                          ✓ {t("settings.ruleLength")}
                        </span>
                        <span className={hasUppercase ? "text-[#15803d]" : "text-[#5e6270]"}>
                          ✓ {t("settings.ruleUpper")}
                        </span>
                        <span className={hasNumber ? "text-[#15803d]" : "text-[#5e6270]"}>
                          ✓ {t("settings.ruleNumber")}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div>
                  <Input
                    id="confirmPassword"
                    type="password"
                    label={t("auth.confirmPassword")}
                    labelClassName="text-[#22252e] font-semibold"
                    placeholder={t("auth.confirmPasswordPlaceholder")}
                    errorMessage={errors.confirmPassword?.message}
                    {...register("confirmPassword")}
                    aria-invalid={errors.confirmPassword ? "true" : "false"}
                  />
                </div>
              </div>

              <Button type="submit" size="lg" loading={isSubmitting}>
                <span>{t("auth.createHorecaAccount")}</span>
                {!isSubmitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            </form>
          </div>
        ) : (
          <RegistrationCompleteCard
            eyebrow={t("auth.verificationNoticeTitle")}
            title={t("auth.verificationNoticeTitle")}
            description={t("auth.verificationNoticeDesc")}
            registeredEmail={registeredEmail}
            verificationCode={verificationCode}
            onVerificationCodeChange={setVerificationCode}
            onConfirm={handleConfirm}
            onResend={handleResend}
            isSubmitting={isSubmitting}
            isResending={isResending}
            error={submitError}
            successMessage={successMessage}
          />
        )}

        <p className="mt-6 text-center text-sm text-[#22252e] dark:text-slate-300">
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
