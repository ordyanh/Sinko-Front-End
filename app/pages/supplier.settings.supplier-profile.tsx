import { Tags, Store } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "~/shared/ui/button";
import Select from "~/shared/ui/form/select";
import { DashboardPageContent, SettingsTabs } from "~/shared/ui";
import { useToast } from "~/shared/ui/toast";
import { getLocalizedCategoryName, useTranslation } from "~/shared/lib/i18n";
import {
  createSupplierCategory,
  getLoggedInUser,
  getSupplierCategories,
  getSupplierProfile,
  saveSupplierProfile,
  type StoredSupplierCategory,
} from "~/shared/lib/indexed-db";

export default function SupplierProfilePage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categories, setCategories] = useState<StoredSupplierCategory[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      if (!user || user.role !== "supplier") return;

      const [storedCategories, profile] = await Promise.all([
        getSupplierCategories(user.id),
        getSupplierProfile(user.id),
      ]);
      if (!isCurrent) return;

      setAccountId(user.id);
      setCategories(storedCategories);
      setCategoryIds(profile.categoryIds);
      setDescription(profile.description);
      setIsLoading(false);
    })().catch(() => {
      if (!isCurrent) return;
      setError("__LOAD_SUPPLIER_PROFILE_ERROR__");
      setIsLoading(false);
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  async function handleCategoriesChange(nextValue: string | string[]) {
    if (!accountId) return;

    const nextValues = Array.isArray(nextValue) ? nextValue : [nextValue];
    const categoryIdsByName = new Map(
      categories.map((category) => [category.name.toLocaleLowerCase(), category.id]),
    );

    try {
      const resolvedCategoryIds = await Promise.all(
        nextValues.map(async (value) => {
          if (categories.some((category) => category.id === value)) return value;

          const knownId = categoryIdsByName.get(value.toLocaleLowerCase());
          if (knownId) return knownId;

          const category = await createSupplierCategory(accountId, value);
          setCategories((currentCategories) =>
            currentCategories.some((current) => current.id === category.id)
              ? currentCategories
              : [...currentCategories, category].sort((first, second) =>
                  first.name.localeCompare(second.name),
                ),
          );
          return category.id;
        }),
      );
      setCategoryIds([...new Set(resolvedCategoryIds)]);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("products.addCategoryError"));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountId) return;

    setIsSaving(true);
    try {
      await saveSupplierProfile({
        accountId,
        categoryIds,
        description: description.trim(),
      });
      showToast({
        title: t("settings.supplierProfileTitle"),
        description: t("settings.changesSavedDesc"),
        variant: "success",
      });
    } catch {
      setError(t("settings.saveSupplierProfileError"));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DashboardPageContent className="pb-10">
      <form onSubmit={handleSubmit} className="space-y-6">
        <header className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {t("settings.supplierProfileTitle")}
          </p>
          <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {t("settings.supplierCategories")}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-[#5e6270]">
            {t("settings.supplierCategoriesSubtitle")}
          </p>
        </header>

        <SettingsTabs accountType="supplier" />

        <div className="space-y-6">
          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                <Tags className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold text-[#22252e]">{t("auth.categories")}</h2>
                <p className="mt-0.5 text-[13px] text-[#5e6270]">
                  {t("settings.categoriesSearchPrompt")}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="supplier-categories" className="mb-2 block text-[13px] font-semibold text-[#22252e]">
                {t("auth.categories")}
              </label>
              <Select
                id="supplier-categories"
                multiple
                creatable
                createLabel={(value) => `${t("common.add")} “${value}”`}
                disabled={isLoading || isSaving}
                value={categoryIds}
                onValueChange={handleCategoriesChange}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {getLocalizedCategoryName(category.name, t)}
                  </option>
                ))}
              </Select>
              <p className="mt-2 text-xs text-[#5e6270]">
                {t("settings.categoriesSearchPrompt")}
              </p>
            </div>
          </section>

          <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold text-[#22252e]">{t("settings.supplierDescription")}</h2>
                <p className="mt-0.5 text-[13px] text-[#5e6270]">
                  {t("settings.supplierDescriptionSubtitle")}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="supplier-description" className="mb-2 block text-[13px] font-semibold text-[#22252e]">
                {t("products.description")}
              </label>
              <textarea
                id="supplier-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={isLoading || isSaving}
                rows={5}
                placeholder={t("settings.supplierDescriptionSubtitle")}
                className="block w-full resize-y rounded-[12px] border border-[#e3e6ec] bg-white px-4 py-3 text-sm text-[#22252e] placeholder:text-[#8a8f9e] transition hover:border-[#cfd5e2] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-[#f7f8fa]"
              />
            </div>
          </section>

          {error ? (
            <p role="alert" className="rounded-[14px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-sm font-medium text-[#dc2626]">
              {error === "__LOAD_SUPPLIER_PROFILE_ERROR__"
                ? t("settings.loadSupplierProfileError")
                : error}
            </p>
          ) : null}

          <Button type="submit" className="w-auto!" loading={isSaving} disabled={isLoading}>
            {t("settings.saveSupplierProfile")}
          </Button>
        </div>
      </form>
    </DashboardPageContent>
  );
}
