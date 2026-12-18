import { type FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  supplierRegistrationSchema,
  toSupplierRegisterRequest,
  type SupplierRegistrationValues,
} from "~/entities/supplier";
import Button from "~/shared/ui/button";
import { FieldError, Input, Select } from "~/shared/ui/form";
import RegistrationCompleteCard from "~/shared/ui/registration-complete-card";
import { LanguageSwitcher, SynkoLogo, ThemeToggle } from "~/shared/ui";
import {
  getBackendLangId,
  getLocalizedCategoryName,
  translateValidationMessage,
  useTranslation,
} from "~/shared/lib/i18n";
import { registerSupplier, resendSupplierCode, verifySupplier } from "~/shared/api/auth";
import { ApiError } from "~/shared/api/http";
import { useFetcher, useNavigate } from "react-router";

type CategoriesLoaderResponse =
  | { ok: true; categories: Array<{ id: number; name: string }> }
  | { ok: false; error: string };

export default function RegisterSupplierForm() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const categoriesFetcher = useFetcher<CategoriesLoaderResponse>();
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<
    Array<{ id: number; name: string }>
  >([]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SupplierRegistrationValues>({
    mode: "onBlur",
    shouldUnregister: true,
    resolver: zodResolver(supplierRegistrationSchema),
    defaultValues: {
      companyName: "",
      email: "",
      mobile: "",
      address: "",
      taxCode: "",
      password: "",
      confirmPassword: "",
      categoryIds: [],
    },
  });
  const isLoadingCategories = categoriesFetcher.state !== "idle";
  const watchedPassword = watch("password") ?? "";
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
    const langId = getBackendLangId(language);
    categoriesFetcher.load(`/api/categories?langId=${langId}`);
  }, [language]);

  useEffect(() => {
    if (!categoriesFetcher.data) {
      return;
    }

    if (!categoriesFetcher.data.ok) {
      setCategoriesError(categoriesFetcher.data.error);
      setCategoryOptions([]);
      return;
    }

    setCategoriesError(null);
    setCategoryOptions(categoriesFetcher.data.categories);

    if (categoriesFetcher.data.categories.length === 0) {
      setCategoriesError(t("settings.noCategoriesReturned"));
    }
  }, [categoriesFetcher.data, t]);

  const handleRegister = async (values: SupplierRegistrationValues) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const requestPayload = toSupplierRegisterRequest(values);
      await registerSupplier(requestPayload);
      setRegisteredEmail(values.email.trim());
      setRegistrationComplete(true);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError(t("settings.supplierRegisterError"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    try {
      await verifySupplier({ email: registeredEmail, verificationCode });
      navigate("/login");
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : t("common.error"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!registeredEmail) return;
    setSubmitError(null);
    setSuccessMessage(null);
    setIsResending(true);
    try {
      await resendSupplierCode({ email: registeredEmail });
      setSuccessMessage(t("settings.emailVerificationSent"));
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main
      data-account-type="supplier"
      className="min-h-dvh bg-[#f5f8fd] px-4 py-10 text-[#22252e] sm:px-6 dark:bg-[#0b0f17] dark:text-slate-100"
    >
      <div className="relative mx-auto w-full max-w-[680px]">
        <div className="mb-7 flex justify-center">
          <a href="/" className="inline-flex items-center">
            <SynkoLogo accent="blue" size="md" />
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

        {registrationComplete ? (
          <RegistrationCompleteCard
            eyebrow={t("auth.verificationNoticeTitle")}
            title={t("auth.verificationNoticeTitle")}
            description={t("auth.verificationNoticeDesc")}
            registeredEmail={registeredEmail}
            verificationCode={verificationCode}
            onVerificationCodeChange={setVerificationCode}
            onConfirm={(event) => void handleConfirmOtp(event)}
            onResend={() => void handleResendOtp()}
            isSubmitting={isSubmitting}
            isResending={isResending}
            error={submitError}
            successMessage={successMessage}
          />
        ) : (
          <div className="rounded-[36px] border border-[#e6e8ee] bg-white p-7 shadow-[0_16px_44px_rgba(15,23,42,0.07)] sm:p-11 dark:border-slate-800 dark:bg-[#131b2a]">
            {/* Pill Segmented Role Tabs (Figma 121:402) */}
            <div className="mb-8 grid grid-cols-2 rounded-full border border-[#e6e8ee] bg-[#f2f3f6] p-1.5 dark:border-slate-700 dark:bg-slate-800/80">
              <a
                href="/register-horeca"
                className="flex min-h-[44px] items-center justify-center rounded-full py-2 text-sm font-semibold text-[#5e6270] transition hover:text-[#22252e] dark:text-slate-400 dark:hover:text-white"
              >
                {t("auth.horecaTitle")}
              </a>
              <span className="flex min-h-[44px] items-center justify-center rounded-full bg-white py-2 text-sm font-semibold text-[#1d4ed8] shadow-xs dark:bg-[#131b2a] dark:text-blue-400">
                {t("auth.supplierTitle")}
              </span>
            </div>

            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1d4ed8] dark:text-blue-400">
                {t("auth.supplierRegistrationEyebrow")}
              </p>
              <h1 className="mt-3 text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] dark:text-white">
                {t("auth.supplierRegistrationTitle")}
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#5e6270] dark:text-slate-400">
                {t("auth.supplierRegistrationSubtitle")}
              </p>
            </div>

            {submitError ? (
              <div className="mb-6 rounded-2xl border border-[#fecaca] bg-[#fef3f2] px-4 py-3 text-sm leading-6 text-[#b42318]">
                {translateValidationMessage(submitError, t)}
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
                    placeholder="sales@supplier.am"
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

                <div className="sm:col-span-2">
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

                <div className="sm:col-span-2">
                  <label
                    className="mb-2 block text-sm font-semibold text-[#22252e] dark:text-slate-200"
                    htmlFor="categoryIds"
                  >
                    {t("auth.categories")}
                  </label>
                  <Controller
                    control={control}
                    name="categoryIds"
                    render={({ field }) => {
                      const selectedIds = field.value ?? [];
                      const toggleCategory = (catId: number) => {
                        if (selectedIds.includes(catId)) {
                          field.onChange(selectedIds.filter((id) => id !== catId));
                        } else {
                          field.onChange([...selectedIds, catId]);
                        }
                      };

                      return (
                        <div className="space-y-3">
                          {categoryOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {categoryOptions.map((option) => {
                                const isSelected = selectedIds.includes(option.id);
                                return (
                                  <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => toggleCategory(option.id)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                      isSelected
                                        ? "border border-[#2563eb] bg-[#eff6ff] text-[#1d4ed8]"
                                        : "border border-[#e6e8ee] bg-white text-[#5e6270] hover:border-[#c7dbfd] hover:text-[#1d4ed8]"
                                    }`}
                                  >
                                    <span>{isSelected ? "✓" : "+"}</span>
                                    <span>{getLocalizedCategoryName(option.name, t)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : null}
                          <Select
                            id="categoryIds"
                            multiple
                            value={selectedIds.map((item) => String(item))}
                            onValueChange={(nextValues) => {
                              const values = Array.isArray(nextValues)
                                ? nextValues
                                : [nextValues];
                              field.onChange(
                                values
                                  .map((value) => Number(value))
                                  .filter(
                                    (value) => Number.isInteger(value) && value > 0,
                                  ),
                              );
                            }}
                            error={Boolean(errors.categoryIds)}
                            disabled={
                              isLoadingCategories || categoryOptions.length === 0
                            }
                          >
                            {categoryOptions.map((option) => (
                              <option key={option.id} value={option.id}>
                                {getLocalizedCategoryName(option.name, t)}
                              </option>
                            ))}
                          </Select>
                        </div>
                      );
                    }}
                  />
                  <FieldError message={errors.categoryIds?.message} />
                  {categoriesError ? (
                    <p className="mt-2 text-sm text-[#b42318]">
                      {translateValidationMessage(categoriesError, t)}
                    </p>
                  ) : isLoadingCategories ? (
                    <p className="mt-2 text-sm text-[#5e6270]">
                      {t("common.loading")}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-[#5e6270]">
                      {t("auth.categoriesSelectPlaceholder")}
                    </p>
                  )}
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
                <span>{t("auth.createSupplierAccount")}</span>
                {!isSubmitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            </form>
          </div>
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
