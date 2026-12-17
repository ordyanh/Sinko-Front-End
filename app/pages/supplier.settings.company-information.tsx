import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, PencilLine } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { armenianPhoneSchema } from "~/shared/lib/phone-validation";
import Button from "~/shared/ui/button";
import { Input } from "~/shared/ui/form";
import Modal from "~/shared/ui/modal";
import { useToast } from "~/shared/ui/toast";
import { DashboardPageContent, ArmeniaMapPicker, AddressAutocomplete, SettingsTabs, type Coordinates } from "~/shared/ui";
import { getCompanyInfo, updateCompany } from "~/shared/api";
import { useTranslation } from "~/shared/lib/i18n";

const companyInfoSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required."),
  phoneNumber: armenianPhoneSchema,
  companyAddress: z.string().trim().min(1, "Company address is required."),
  productCategories: z
    .string()
    .trim()
    .min(1, "Product categories are required."),
  serviceAreas: z.string().trim().min(1, "Service areas are required."),
  taxId: z.string().trim().min(1, "HVHH is required."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
});

type CompanyInfoState = z.infer<typeof companyInfoSchema>;

const initialCompanyInfo: CompanyInfoState = {
  companyName: "",
  phoneNumber: "",
  companyAddress: "",
  productCategories: "",
  serviceAreas: "",
  taxId: "",
  email: "",
};

export default function SupplierCompanyInformationPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [companyInfo, setCompanyInfo] = useState(initialCompanyInfo);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [mapCoords, setMapCoords] = useState<Coordinates>({ lat: null, lon: null });
  const form = useForm<CompanyInfoState>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues: initialCompanyInfo,
  });
  const {
    register,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    let isCurrent = true;
    getCompanyInfo()
      .then((info) => {
        if (!isCurrent || !info) return;
        const merged: CompanyInfoState = {
          companyName: info.companyName || "",
          phoneNumber: info.phoneNumber || "",
          companyAddress: info.address || "",
          productCategories: info.description || "",
          serviceAreas: (info.customServiceAreas?.join(", ")) || "",
          taxId: info.hvhh || info.taxCode || "",
          email: info.email || "",
        };
        setCompanyInfo(merged);
        reset(merged);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [reset]);

  function openEditModal() {
    reset(companyInfo);
    setIsEditModalOpen(true);
  }

  function closeEditModal() {
    if (!isSubmitting) {
      setIsEditModalOpen(false);
    }
  }

  const handleSave: SubmitHandler<CompanyInfoState> = async (values) => {
    try {
      await updateCompany({
        companyName: values.companyName,
        phoneNumber: values.phoneNumber,
        address: values.companyAddress,
        description: values.productCategories,
      });
    } catch {
      // Backend offline / error; local state will still update
    }

    setCompanyInfo(values);
    reset(values);
    setIsEditModalOpen(false);
    showToast({
      title: t("settings.companyInfoTitle"),
      description: t("settings.languageUpdatedDesc"),
      variant: "success",
    });
  };

  return (
    <DashboardPageContent className="pb-10">
      <div className="space-y-6">
        <header className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {t("settings.account")}
          </p>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {t("settings.companyInfoTitle")}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[#5e6270]">
            {t("settings.companyInfoSubtitle")}
          </p>
        </header>

        <SettingsTabs accountType="supplier" />

        <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-[#22252e]">
                  {t("settings.supplierProfileTitle")}
                </h2>
                <p className="mt-0.5 text-[13px] text-[#5e6270]">
                  {t("settings.supplierProfileSubtitle")}
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="gap-2 sm:w-auto"
              onClick={openEditModal}
            >
              <PencilLine className="h-4 w-4" aria-hidden="true" />
              {t("settings.editCompanyInfo")}
            </Button>
          </div>

          <dl className="mt-7 grid gap-x-10 sm:grid-cols-2">
            <CompanyInfoDetail label={t("auth.companyName")} value={companyInfo.companyName} />
            <CompanyInfoDetail label={t("auth.mobile")} value={companyInfo.phoneNumber} />
            <CompanyInfoDetail label={t("auth.address")} value={companyInfo.companyAddress} />
            <CompanyInfoDetail label={t("auth.taxCode")} value={companyInfo.taxId} />
            <CompanyInfoDetail label={t("auth.email")} value={companyInfo.email} />
            <CompanyInfoDetail label={t("auth.categories")} value={companyInfo.productCategories} />
            <CompanyInfoDetail label={t("auth.activityType")} value={companyInfo.serviceAreas} />
          </dl>
        </section>
      </div>

      <Modal
        isOpen={isEditModalOpen}
        size="xl"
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

            <div className="space-y-2 sm:col-span-2">
              <AddressAutocomplete
                id="companyAddress"
                label={t("auth.address")}
                placeholder={t("auth.addressPlaceholder") || "г. Ереван, ул. ..."}
                value={form.watch("companyAddress")}
                onChange={(val) => {
                  form.setValue("companyAddress", val, { shouldValidate: true });
                }}
                onSelectAddress={(resolvedAddress, coords) => {
                  form.setValue("companyAddress", resolvedAddress, { shouldValidate: true });
                  setMapCoords(coords);
                }}
                errorMessage={errors.companyAddress?.message}
              />

              <div className="pt-1">
                <ArmeniaMapPicker
                  value={mapCoords}
                  onChange={(c) => {
                    setMapCoords(c);
                  }}
                  onAddressResolved={(addr) => {
                    if (addr) {
                      form.setValue("companyAddress", addr, { shouldValidate: true });
                    }
                  }}
                  initialAddressQuery={form.getValues("companyAddress")}
                  height="350px"
                />
              </div>
            </div>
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
              errorMessage={errors.productCategories?.message}
              {...register("productCategories")}
            />
            <Input
              id="serviceAreas"
              label={t("auth.activityType")}
              className="sm:col-span-2"
              errorMessage={errors.serviceAreas?.message}
              {...register("serviceAreas")}
            />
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
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5e6270]">
        {label}
      </dt>
      <dd className={`mt-1.5 text-sm font-semibold leading-6 ${value ? "text-[#22252e]" : "text-[#8a8f9e]"}`}>
        {value || "—"}
      </dd>
    </div>
  );
}
