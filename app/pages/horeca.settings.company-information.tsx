import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Building2, CheckCircle2, FileSpreadsheet, Lock, MapPin, PencilLine, Plus, RefreshCw } from "lucide-react";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { horecaSoftwareOptions } from "~/entities/horeca";
import Button from "~/shared/ui/button";
import { FieldError, Input, Select } from "~/shared/ui/form";
import Modal from "~/shared/ui/modal";
import { useToast } from "~/shared/ui/toast";
import { DashboardPageContent, ArmeniaMapPicker, AddressAutocomplete, SettingsTabs } from "~/shared/ui";
import { getCurrentUserEmployeeRole } from "~/shared/lib/auth-token";
import {
  getDeliveryAddressesForCurrentHoreca,
  saveDeliveryAddressForCurrentHoreca,
  syncDeliveryAddressesForCurrentHoreca,
  updateCurrentUserSoftWareName,
  type StoredDeliveryAddress,
} from "~/shared/lib/indexed-db";
import {
  getCompanyInfo,
  updateCompany,
  updateCompanySoftware,
  requestEmailChange,
  requestHvhhChange,
  addDeliveryPoint,
  HORECA_SOFTWARE_VALUES,
  normalizeSoftWareName,
  type CompanyInfoDto,
  type SoftWareName,
  type UpdateCompanyRequest,
} from "~/shared/api";
import { useTranslation } from "~/shared/lib/i18n";
import { armenianPhoneSchema } from "~/shared/lib/phone-validation";

const companyInfoSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required."),
  phoneNumber: armenianPhoneSchema,
  companyAddress: z.string().trim().min(1, "Company address is required."),
  productCategories: z.string().trim().min(1, "Product categories are required."),
  serviceAreas: z.string().trim().min(1, "Service areas are required."),
  taxId: z.string().trim().min(1, "HVHH is required."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  softWareName: z.union([z.enum(HORECA_SOFTWARE_VALUES), z.literal("")]).optional(),
});

type CompanyInfoState = z.infer<typeof companyInfoSchema>;

const initialCompanyInfo: CompanyInfoState = {
  companyName: "Cascade Bistro LLC",
  phoneNumber: "+374 10 432100",
  companyAddress: "Tumanyan St 18, Kentron, Yerevan",
  productCategories: "Armenian Cuisine, European Cuisine, Catering",
  serviceAreas: "Kentron, Arabkir, Ajapnyak",
  taxId: "00876543",
  email: "hello@cascadebistro.am",
  softWareName: "",
};

const deliveryAddressFormSchema = z.object({
  label: z.string().trim().max(80, "Address name must be 80 characters or fewer.").optional(),
  fullAddress: z.string().trim().min(1, "Full address is required."),
  contactPerson: z.string().trim().min(1, "Contact person is required."),
  contactPhone: armenianPhoneSchema,
  lat: z.number().nullable().optional(),
  lon: z.number().nullable().optional(),
});

type DeliveryAddressFormValues = z.infer<typeof deliveryAddressFormSchema>;

function getDeliveryAddressFormDefaults(
  address?: StoredDeliveryAddress,
): DeliveryAddressFormValues {
  return {
    label: address?.label ?? "",
    fullAddress: address?.fullAddress ?? "",
    contactPerson: address?.contactPerson ?? "",
    contactPhone: address?.contactPhone ?? "",
    lat: address?.lat ?? null,
    lon: address?.lon ?? null,
  };
}

export default function HorecaCompanyInformationPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [companyInfo, setCompanyInfo] = useState<CompanyInfoState>(initialCompanyInfo);
  const [rawCompanyData, setRawCompanyData] = useState<CompanyInfoDto | null>(null);
  const [isLoadingCompany, setIsLoadingCompany] = useState(true);
  const [companyLoadError, setCompanyLoadError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deliveryAddresses, setDeliveryAddresses] = useState<StoredDeliveryAddress[]>([]);
  const [isLoadingDeliveryAddresses, setIsLoadingDeliveryAddresses] = useState(true);
  const [deliveryAddressLoadError, setDeliveryAddressLoadError] = useState<string>();
  const [isDeliveryAddressModalOpen, setIsDeliveryAddressModalOpen] = useState(false);
  const [editingDeliveryAddress, setEditingDeliveryAddress] = useState<StoredDeliveryAddress>();
  const [changingAddressId, setChangingAddressId] = useState<string>();
  const [selectedSoftware, setSelectedSoftware] = useState<SoftWareName | "">("");
  const [isSavingSoftware, setIsSavingSoftware] = useState(false);

  const employeeRole = getCurrentUserEmployeeRole();
  const isPurchasingEmployee = employeeRole === "PurchasingEmployee";

  const form = useForm<CompanyInfoState>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues: initialCompanyInfo,
  });
  const {
    register,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  const resetRef = useRef(reset);
  resetRef.current = reset;

  const deliveryAddressForm = useForm<DeliveryAddressFormValues>({
    resolver: zodResolver(deliveryAddressFormSchema),
    defaultValues: getDeliveryAddressFormDefaults(),
  });
  const {
    register: registerDeliveryAddress,
    reset: resetDeliveryAddress,
    setError: setDeliveryAddressError,
    formState: { errors: deliveryAddressErrors, isSubmitting: isSavingDeliveryAddress },
  } = deliveryAddressForm;

  const loadCompanyData = useCallback(async () => {
    setIsLoadingCompany(true);
    setCompanyLoadError(null);
    try {
      const info = await getCompanyInfo();
      if (info) {
        setRawCompanyData(info);

        const categoriesString =
          info.productCategories && info.productCategories.length > 0
            ? info.productCategories.map((c) => c.name).join(", ")
            : info.description || initialCompanyInfo.productCategories;

        const serviceAreasString =
          (info.customServiceAreas && info.customServiceAreas.length > 0
            ? info.customServiceAreas.join(", ")
            : info.serviceAreas?.map((s) => s.name).join(", ")) || initialCompanyInfo.serviceAreas;

        const normalizedSoftware = normalizeSoftWareName(
          info.softWareName ?? info.SoftWareName,
        );

        const merged: CompanyInfoState = {
          companyName: info.companyName || initialCompanyInfo.companyName,
          phoneNumber: info.phoneNumber || initialCompanyInfo.phoneNumber,
          companyAddress: info.address || initialCompanyInfo.companyAddress,
          productCategories: categoriesString,
          serviceAreas: serviceAreasString,
          taxId: info.taxCode || info.hvhh || initialCompanyInfo.taxId,
          email: info.email || initialCompanyInfo.email,
          softWareName: normalizedSoftware ?? "",
        };

        setCompanyInfo(merged);
        setSelectedSoftware(normalizedSoftware ?? "");
        resetRef.current(merged);
        void updateCurrentUserSoftWareName(normalizedSoftware);

        if (info.deliveryAddresses && Array.isArray(info.deliveryAddresses)) {
          const mapped: StoredDeliveryAddress[] = info.deliveryAddresses.map((da) => ({
            id: da.id,
            label: da.label || undefined,
            fullAddress: da.fullAddress,
            contactPerson: da.contactPerson ?? "",
            contactPhone: da.contactPhone ?? "",
            active: da.active,
            approved: da.approved,
            accountId: info.id ?? "current-company",
            lat: da.lat ?? null,
            lon: da.lon ?? null,
          }));
          setDeliveryAddresses(mapped);
          void syncDeliveryAddressesForCurrentHoreca(mapped);
        }
      }
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : "__LOAD_COMPANY_ERROR__";
      setCompanyLoadError(msg);
    } finally {
      setIsLoadingCompany(false);
      setIsLoadingDeliveryAddresses(false);
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;

    void loadCompanyData();

    void getDeliveryAddressesForCurrentHoreca()
      .then((addresses) => {
        if (isCurrent && addresses.length > 0) {
          setDeliveryAddresses((prev) => (prev.length === 0 ? addresses : prev));
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setDeliveryAddressLoadError(
            error instanceof Error && error.message ? error.message : "__LOAD_ADDRESSES_ERROR__",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoadingDeliveryAddresses(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [loadCompanyData]);

  function openEditModal() {
    if (isPurchasingEmployee) {
      showToast({
        title: t("settings.accessRestricted"),
        description: t("settings.purchasingCannotModify"),
        variant: "error",
      });
      return;
    }
    reset(companyInfo);
    setIsEditModalOpen(true);
  }

  function closeEditModal() {
    if (!isSubmitting) {
      setIsEditModalOpen(false);
    }
  }

  const handleSave: SubmitHandler<CompanyInfoState> = async (values) => {
    if (isPurchasingEmployee) {
      showToast({
        title: t("settings.accessRestricted"),
        description: t("settings.purchasingCannotModify"),
        variant: "error",
      });
      return;
    }

    try {
      const customAreas = values.serviceAreas
        ? values.serviceAreas.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      const normalizedSoftware = normalizeSoftWareName(values.softWareName);

      const updatePayload: UpdateCompanyRequest = {
        companyName: values.companyName,
        phoneNumber: values.phoneNumber,
        address: values.companyAddress,
        description: values.productCategories,
        customServiceAreas: customAreas,
        softWareName: normalizedSoftware,
        clearSoftWareName: !normalizedSoftware,
      };

      const result = await updateCompany(updatePayload);
      setSelectedSoftware(normalizedSoftware ?? "");
      void updateCurrentUserSoftWareName(normalizedSoftware);

      if (values.taxId && values.taxId !== companyInfo.taxId) {
        try {
          await requestHvhhChange({
            newHvhh: values.taxId,
            reason: "Updated via company information settings",
          });
          showToast({
            title: t("settings.taxIdRequested"),
            description: t("settings.taxIdRequestedDesc"),
            variant: "info",
          });
        } catch (hvhhErr) {
          showToast({
            title: t("settings.taxIdRequestFailed"),
            description:
              hvhhErr instanceof Error ? hvhhErr.message : t("settings.taxIdRequestFailedDesc"),
            variant: "error",
          });
        }
      }

      if (values.email && values.email.toLowerCase() !== companyInfo.email.toLowerCase()) {
        try {
          await requestEmailChange({
            newEmail: values.email,
          });
          showToast({
            title: t("settings.emailVerificationSent"),
            description: t("settings.emailVerificationSentDesc", { email: values.email }),
            variant: "info",
          });
        } catch (emailErr) {
          showToast({
            title: t("settings.emailChangeFailed"),
            description:
              emailErr instanceof Error ? emailErr.message : t("settings.emailChangeFailedDesc"),
            variant: "error",
          });
        }
      }

      setCompanyInfo(values);
      reset(values);
      setIsEditModalOpen(false);

      if (result?.status === "pending_approval") {
        showToast({
          title: t("settings.changesPendingApproval"),
          description: result.message || t("settings.changesPendingApprovalDesc"),
          variant: "info",
        });
      } else {
        showToast({
          title: t("settings.companyUpdated"),
          description: t("settings.companyUpdatedDesc"),
          variant: "success",
        });
      }

      void loadCompanyData();
    } catch (error) {
      showToast({
        title: t("settings.couldNotUpdateCompany"),
        description:
          error instanceof Error ? error.message : t("settings.checkInputsAndRetry"),
        variant: "error",
      });
    }
  };

  async function handleSaveSoftware() {
    if (isPurchasingEmployee) {
      showToast({
        title: t("settings.accessRestricted"),
        description: t("settings.purchasingCannotModify"),
        variant: "error",
      });
      return;
    }

    setIsSavingSoftware(true);
    try {
      const normalized = normalizeSoftWareName(selectedSoftware);
      await updateCompanySoftware(normalized);
      const nextSoftwareValue = normalized ?? "";
      setCompanyInfo((current) => ({ ...current, softWareName: nextSoftwareValue }));
      reset({ ...companyInfo, softWareName: nextSoftwareValue });
      await updateCurrentUserSoftWareName(normalized);
      showToast({
        title: t("settings.accountingSoftwareUpdated"),
        description: normalized
          ? t("settings.accountingSoftwareUpdatedDesc", { software: normalized })
          : t("settings.accountingSoftwareClearedDesc"),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("settings.accountingSoftwareUpdateFailed"),
        description:
          error instanceof Error ? error.message : t("settings.tryAgainMoment"),
        variant: "error",
      });
    } finally {
      setIsSavingSoftware(false);
    }
  }

  function openDeliveryAddressModal(address?: StoredDeliveryAddress) {
    setEditingDeliveryAddress(address);
    resetDeliveryAddress(getDeliveryAddressFormDefaults(address));
    setIsDeliveryAddressModalOpen(true);
  }

  function closeDeliveryAddressModal() {
    if (!isSavingDeliveryAddress) {
      setIsDeliveryAddressModalOpen(false);
      setEditingDeliveryAddress(undefined);
    }
  }

  const handleSaveDeliveryAddress: SubmitHandler<DeliveryAddressFormValues> = async (values) => {
    try {
      try {
        await addDeliveryPoint({
          deliveryAddress: values.fullAddress,
          phoneNumber: values.contactPhone,
          pointName: values.label || values.contactPerson,
          lat: values.lat,
          lon: values.lon,
        });
      } catch (backendErr) {
        console.warn("Backend addDeliveryPoint notice:", backendErr);
      }

      const savedAddress = await saveDeliveryAddressForCurrentHoreca({
        id: editingDeliveryAddress?.id,
        ...values,
        active: editingDeliveryAddress?.active,
      });

      setDeliveryAddresses((currentAddresses) =>
        [...currentAddresses.filter((address) => address.id !== savedAddress.id), savedAddress].sort(
          (first, second) => (first.label ?? first.fullAddress).localeCompare(second.label ?? second.fullAddress),
        ),
      );

      resetDeliveryAddress(getDeliveryAddressFormDefaults(savedAddress));
      setIsDeliveryAddressModalOpen(false);
      setEditingDeliveryAddress(undefined);

      void loadCompanyData();

      showToast({
        title: editingDeliveryAddress
          ? t("settings.deliveryAddressUpdated")
          : t("settings.deliveryAddressAdded"),
        description: t("settings.deliveryAddressSavedDesc"),
        variant: "success",
      });
    } catch (error) {
      setDeliveryAddressError("root.serverError", {
        type: "server",
        message:
          error instanceof Error ? error.message : t("settings.deliveryAddressSaveError"),
      });
    }
  };

  async function setDeliveryAddressActive(address: StoredDeliveryAddress, active: boolean) {
    setChangingAddressId(address.id);
    try {
      const savedAddress = await saveDeliveryAddressForCurrentHoreca({ ...address, active });
      setDeliveryAddresses((currentAddresses) =>
        currentAddresses.map((currentAddress) =>
          currentAddress.id === savedAddress.id ? savedAddress : currentAddress,
        ),
      );
      showToast({
        title: active
          ? t("settings.deliveryAddressActivated")
          : t("settings.deliveryAddressDeactivated"),
        description: active
          ? t("settings.deliveryAddressActivatedDesc")
          : t("settings.deliveryAddressDeactivatedDesc"),
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: t("settings.couldNotUpdateStatus"),
        description: error instanceof Error ? error.message : t("settings.tryAgainMoment"),
        variant: "error",
      });
    } finally {
      setChangingAddressId(undefined);
    }
  }

  return (
    <DashboardPageContent className="pb-12">
      <div className="space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#b83259]">
              {t("settings.account")}
            </p>
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
              {t("settings.companyInfoTitle")}
            </h1>
            <p className="max-w-xl text-sm leading-6 text-[#5e6270]">
              {t("settings.companyInfoSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => void loadCompanyData()}
              disabled={isLoadingCompany}
              className="gap-1.5 sm:w-auto"
            >
              <RefreshCw className={`h-4 w-4 shrink-0 ${isLoadingCompany ? "animate-spin" : ""}`} />
              {t("settings.refresh")}
            </Button>
            <Button
              type="button"
              size="md"
              className="gap-2 sm:w-auto"
              onClick={openEditModal}
              disabled={isPurchasingEmployee || isLoadingCompany}
              title={isPurchasingEmployee ? t("settings.editRestricted") : undefined}
            >
              {isPurchasingEmployee ? (
                <>
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("settings.editRestricted")}
                </>
              ) : (
                <>
                  <PencilLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("settings.editDetails")}
                </>
              )}
            </Button>
          </div>
        </header>

        <SettingsTabs accountType="horeca" />

        {companyLoadError && (
          <div className="flex items-center justify-between rounded-[20px] border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#991b1b]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#dc2626]" />
              <span>
                {companyLoadError === "__LOAD_COMPANY_ERROR__"
                  ? t("settings.loadCompanyError")
                  : companyLoadError}
              </span>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={() => void loadCompanyData()}>
              {t("common.reset")}
            </Button>
          </div>
        )}

        {rawCompanyData && rawCompanyData.updateCount24h !== undefined && rawCompanyData.updateCount24h >= 2 && (
          <div className="flex items-center gap-2.5 rounded-[20px] border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#d97706]" />
            <span>
              <strong>{t("settings.editLimitReached")}:</strong>{" "}
              {t("settings.editLimitReachedDesc", { count: rawCompanyData.updateCount24h })}
            </span>
          </div>
        )}

        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#fff3f6] text-primary">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                  {t("settings.companyDetails")}
                </h2>
                <p className="text-xs text-[#5e6270]">{t("settings.officialProfileVerified")}</p>
              </div>
            </div>

            {rawCompanyData?.subscriptionPlan && (
              <span className="rounded-full border border-[#e6e8ee] bg-[#f7f8fa] px-3 py-1 text-xs font-semibold text-[#3f4451]">
                {t("common.plan")}: {rawCompanyData.subscriptionPlan}
              </span>
            )}
          </div>

          {isLoadingCompany ? (
            <div className="mt-8 flex items-center justify-center py-12 text-[#8a8f9e]">
              <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
              <span>{t("settings.loadingCompanyProfile")}</span>
            </div>
          ) : (
            <dl className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
              <CompanyInfoDetail label={t("auth.companyName")} value={companyInfo.companyName} />
              <CompanyInfoDetail label={t("auth.mobile")} value={companyInfo.phoneNumber} />
              <CompanyInfoDetail label={t("auth.address")} value={companyInfo.companyAddress} />
              <CompanyInfoDetail label={t("auth.taxCode")} value={companyInfo.taxId} />
              <CompanyInfoDetail label={t("auth.email")} value={companyInfo.email} />
              <CompanyInfoDetail label={t("auth.categories")} value={companyInfo.productCategories} />
              <CompanyInfoDetail label={t("auth.activityType")} value={companyInfo.serviceAreas} />
              <CompanyInfoDetail
                label={t("settings.accountingSoftware")}
                value={companyInfo.softWareName || t("common.notProvided")}
              />
            </dl>
          )}
        </section>

        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#fff3f6] text-primary">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                  {t("settings.accountingSoftware")}
                </h2>
                <p
                  id="company-software-desc"
                  className="mt-0.5 max-w-2xl text-xs leading-5 text-[#5e6270]"
                >
                  {t("settings.accountingSoftwareSubtitle")}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-sm">
              <label
                htmlFor="companySoftwareSelect"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#5e6270]"
              >
                {t("settings.accountingSoftwareLabel")}
              </label>
              <Select
                id="companySoftwareSelect"
                aria-describedby="company-software-desc"
                value={selectedSoftware}
                disabled={isPurchasingEmployee || isLoadingCompany || isSavingSoftware}
                onValueChange={(value) => {
                  const normalized = normalizeSoftWareName(String(value));
                  setSelectedSoftware(normalized ?? "");
                }}
              >
                <option value="">{t("auth.accountingSoftwareNone")}</option>
                {horecaSoftwareOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              type="button"
              size="md"
              className="sm:w-auto"
              onClick={() => void handleSaveSoftware()}
              disabled={isPurchasingEmployee || isLoadingCompany}
              loading={isSavingSoftware}
              title={isPurchasingEmployee ? t("settings.editRestricted") : undefined}
            >
              {t("common.save")}
            </Button>
          </div>
        </section>

        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#fff3f6] text-primary">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                  {t("settings.deliveryAddresses")}
                </h2>
                <p className="text-xs text-[#5e6270]">{t("settings.deliveryAddressesDesc")}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="gap-2 sm:w-auto"
              onClick={() => openDeliveryAddressModal()}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t("settings.addDeliveryAddress")}
            </Button>
          </div>

          {isLoadingDeliveryAddresses ? (
            <p className="mt-6 text-sm text-[#5e6270]">{t("settings.loadingDeliveryAddresses")}</p>
          ) : deliveryAddressLoadError ? (
            <p className="mt-6 rounded-[16px] bg-[#fef2f2] px-4 py-3 text-sm text-[#dc2626]">
              {deliveryAddressLoadError === "__LOAD_ADDRESSES_ERROR__"
                ? t("settings.loadDeliveryAddressesError")
                : deliveryAddressLoadError}
            </p>
          ) : deliveryAddresses.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-[#d6dae4] bg-[#f7f8fa] px-5 py-8 text-center">
              <p className="font-bold text-[#22252e]">{t("settings.noDeliveryAddresses")}</p>
              <p className="mt-1 text-sm text-[#5e6270]">{t("settings.addReceivingLocationPrompt")}</p>
            </div>
          ) : (
            <ul className="mt-6 divide-y divide-[#eef0f5] rounded-[20px] border border-[#e6e8ee]">
              {deliveryAddresses.map((address) => (
                <li
                  key={address.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#22252e]">
                        {address.label || t("settings.defaultDeliveryAddressLabel")}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          address.approved
                            ? "bg-[#ecfdf3] text-[#15803d]"
                            : "bg-[#fffbeb] text-[#b45309]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {address.approved ? t("settings.approved") : t("settings.awaitingApproval")}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          address.active
                            ? "bg-[#fff3f6] text-[#b83259]"
                            : "bg-[#f7f8fa] text-[#5e6270]"
                        }`}
                      >
                        {address.active ? t("common.active") : t("common.inactive")}
                      </span>
                      {address.lat && address.lon ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#bbf7d0] bg-[#ecfdf3] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
                          <MapPin className="h-3 w-3" />
                          {address.lat.toFixed(4)}, {address.lon.toFixed(4)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-[#3f4451]">{address.fullAddress}</p>
                    <p className="mt-0.5 text-xs text-[#5e6270]">
                      {address.contactPerson} · {address.contactPhone}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="sm:w-auto"
                      onClick={() => openDeliveryAddressModal(address)}
                    >
                      <PencilLine className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      {t("common.edit")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="border border-[#e6e8ee] sm:w-auto"
                      disabled={changingAddressId === address.id}
                      onClick={() => void setDeliveryAddressActive(address, !address.active)}
                    >
                      {changingAddressId === address.id
                        ? t("common.saving")
                        : address.active
                          ? t("common.deactivate")
                          : t("common.activate")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Modal
        isOpen={isEditModalOpen}
        title={t("settings.editCompanyInfo")}
        description={t("settings.companyInfoSubtitle")}
        onClose={closeEditModal}
      >
        <form
          className="flex flex-col gap-5"
          noValidate
          onSubmit={form.handleSubmit(handleSave)}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="companyName"
              label={t("auth.companyName")}
              autoComplete="organization"
              errorMessage={errors.companyName?.message}
              {...register("companyName")}
            />
            <Input
              id="phoneNumber"
              type="tel"
              label={t("auth.mobile")}
              placeholder={t("auth.mobilePlaceholder")}
              autoComplete="tel"
              errorMessage={errors.phoneNumber?.message}
              {...register("phoneNumber")}
            />
            <Input
              id="companyAddress"
              label={t("auth.address")}
              autoComplete="street-address"
              className="sm:col-span-2"
              errorMessage={errors.companyAddress?.message}
              {...register("companyAddress")}
            />
            <Input
              id="taxId"
              label={t("auth.taxCode")}
              errorMessage={errors.taxId?.message}
              {...register("taxId")}
            />
            <Input
              id="email"
              type="email"
              label={t("auth.email")}
              autoComplete="email"
              errorMessage={errors.email?.message}
              {...register("email")}
            />
            <Input
              id="productCategories"
              label={t("auth.categories")}
              className="sm:col-span-2"
              placeholder={t("settings.categoriesPlaceholder")}
              errorMessage={errors.productCategories?.message}
              {...register("productCategories")}
            />
            <Input
              id="serviceAreas"
              label={t("auth.activityType")}
              className="sm:col-span-2"
              placeholder={t("settings.serviceAreasPlaceholder")}
              errorMessage={errors.serviceAreas?.message}
              {...register("serviceAreas")}
            />
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor="editCompanySoftware"
                  className="block text-sm font-semibold text-[#22252e]"
                >
                  {t("settings.accountingSoftware")}
                </label>
                <span className="text-xs font-medium text-[#8a8f9e]">
                  {t("common.optional")}
                </span>
              </div>
              <Controller
                control={control}
                name="softWareName"
                render={({ field }) => (
                  <Select
                    id="editCompanySoftware"
                    value={field.value ?? ""}
                    onValueChange={(value) => field.onChange(String(value))}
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
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#eef0f5] pt-5">
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-auto"
              onClick={closeEditModal}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="w-full sm:w-auto" loading={isSubmitting}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isDeliveryAddressModalOpen}
        size="xl"
        title={editingDeliveryAddress ? t("settings.editDeliveryAddress") : t("settings.addDeliveryAddress")}
        description={t("settings.deliveryAddressModalDesc")}
        onClose={closeDeliveryAddressModal}
      >
        <form className="flex flex-col gap-5" noValidate onSubmit={deliveryAddressForm.handleSubmit(handleSaveDeliveryAddress)}>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <Input
                id="deliveryAddressLabel"
                label={t("settings.addressNameOptional")}
                placeholder={t("settings.addressNamePlaceholder")}
                errorMessage={deliveryAddressErrors.label?.message}
                {...registerDeliveryAddress("label")}
              />
              <AddressAutocomplete
                id="deliveryAddressFullAddress"
                label={t("settings.fullAddress")}
                placeholder={t("settings.fullAddressPlaceholder")}
                value={deliveryAddressForm.watch("fullAddress") || ""}
                onChange={(val) => {
                  deliveryAddressForm.setValue("fullAddress", val, { shouldValidate: true });
                }}
                onSelectAddress={(selectedAddr, coords) => {
                  deliveryAddressForm.setValue("fullAddress", selectedAddr, { shouldValidate: true });
                  deliveryAddressForm.setValue("lat", coords.lat, { shouldValidate: true });
                  deliveryAddressForm.setValue("lon", coords.lon, { shouldValidate: true });
                }}
                hint={t("settings.addressInputHint")}
                errorMessage={deliveryAddressErrors.fullAddress?.message}
              />
              <Input
                id="deliveryAddressContactPerson"
                label={t("settings.contactPerson")}
                autoComplete="name"
                errorMessage={deliveryAddressErrors.contactPerson?.message}
                {...registerDeliveryAddress("contactPerson")}
              />
              <Input
                id="deliveryAddressContactPhone"
                type="tel"
                label={t("settings.contactPhone")}
                placeholder={t("auth.mobilePlaceholder")}
                autoComplete="tel"
                errorMessage={deliveryAddressErrors.contactPhone?.message}
                {...registerDeliveryAddress("contactPhone")}
              />
              <FieldError message={deliveryAddressErrors.root?.serverError?.message} />
            </div>

            <div className="flex flex-col gap-2 lg:col-span-7">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5e6270]">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {t("settings.armeniaMapTitle")}
                </label>
                {deliveryAddressForm.watch("lat") && deliveryAddressForm.watch("lon") ? (
                  <span className="rounded-full border border-[#bbf7d0] bg-[#ecfdf3] px-2.5 py-0.5 text-[11px] font-medium text-[#15803d]">
                    {t("settings.pointSelected")}: {deliveryAddressForm.watch("lat")?.toFixed(4)},{" "}
                    {deliveryAddressForm.watch("lon")?.toFixed(4)}
                  </span>
                ) : (
                  <span className="text-[11px] text-[#8a8f9e]">
                    {t("settings.pointNotSelected")}
                  </span>
                )}
              </div>
              <ArmeniaMapPicker
                value={{
                  lat: deliveryAddressForm.watch("lat") ?? null,
                  lon: deliveryAddressForm.watch("lon") ?? null,
                }}
                onChange={(coords) => {
                  deliveryAddressForm.setValue("lat", coords.lat, { shouldValidate: true });
                  deliveryAddressForm.setValue("lon", coords.lon, { shouldValidate: true });
                }}
                onAddressResolved={(resolvedAddr) => {
                  if (resolvedAddr) {
                    deliveryAddressForm.setValue("fullAddress", resolvedAddr, { shouldValidate: true });
                  }
                }}
                initialAddressQuery={deliveryAddressForm.getValues("fullAddress")}
                height="420px"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#eef0f5] pt-5">
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-auto"
              onClick={closeDeliveryAddressModal}
              disabled={isSavingDeliveryAddress}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="w-full sm:w-auto" loading={isSavingDeliveryAddress}>
              {editingDeliveryAddress ? t("common.save") : t("settings.addAddress")}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardPageContent>
  );
}

type CompanyInfoDetailProps = {
  label: string;
  value: string;
};

function CompanyInfoDetail({ label, value }: CompanyInfoDetailProps) {
  return (
    <div className="border-b border-[#eef0f5] py-4 last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0">
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5e6270]">{label}</dt>
      <dd className={`mt-1.5 text-sm font-semibold leading-6 ${value ? "text-[#22252e]" : "text-[#8a8f9e]"}`}>
        {value || "—"}
      </dd>
    </div>
  );
}
