import {
  ArrowLeft,
  ChevronDown,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import Input from "~/shared/ui/form/input";
import Select from "~/shared/ui/form/select";
import { DashboardHeaderActions, DashboardPageContent } from "~/shared/ui";
import {
  formatLocalizedCurrency,
  getLocalizedCategoryName,
  getLocalizedUnitName,
  useTranslation,
} from "~/shared/lib/i18n";
import {
  compressProductImage,
  formatImageFileSize,
  ProductImageValidationError,
} from "~/shared/lib/image-compression";
import {
  IndividualPricesSection,
  type IndividualPrice,
} from "~/features/individual-prices";
import {
  createSupplierCategory,
  createSupplierProductId,
  getHorecaUsers,
  getLoggedInUser,
  getSupplierCategories,
  getSupplierProduct,
  getSupplierProfile,
  saveSupplierProduct,
  saveSupplierProfile,
  type LoggedInUser,
  type StoredSupplierCategory,
  type SupplierProductStatus,
} from "~/shared/lib/indexed-db";

const packageUnitTypes = [
  "Piece (հատ)",
  "Kilogram (կգ)",
  "Gram (գ)",
  "Liter (լ)",
  "Milliliter (մլ)",
  "Package",
  "Custom selling unit",
] as const;
type PackageUnitType = (typeof packageUnitTypes)[number];

type SellingOptionDraft = {
  id: string;
  quantity: string;
  unitType: PackageUnitType;
  piecesPerPackage: string;
  customUnit: string;
  price: string;
  compareAtPrice: string;
  minimumOrderQuantity: string;
  companyPrices: IndividualPrice[];
};

function isPositiveWholeNumber(value: string) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0;
}

function createSellingOption(id: string): SellingOptionDraft {
  return {
    id,
    quantity: "",
    unitType: "Piece (հատ)",
    piecesPerPackage: "",
    customUnit: "",
    price: "",
    compareAtPrice: "",
    minimumOrderQuantity: "1",
    companyPrices: [],
  };
}

export default function SupplierProductDetailPage() {
  const { t, language } = useTranslation();
  const formatAmd = useCallback(
    (value: number) => formatLocalizedCurrency(value, language),
    [language],
  );
  const { productId } = useParams();
  const navigate = useNavigate();
  const isNewProduct = productId === "new";
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<StoredSupplierCategory[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [status, setStatus] = useState<SupplierProductStatus>("Active");
  const [sellingOptions, setSellingOptions] = useState<SellingOptionDraft[]>([
    createSellingOption("option-1"),
  ]);
  const [sellingOptionsError, setSellingOptionsError] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [savedServerImageUrl, setSavedServerImageUrl] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{
    originalSize: number;
    compressedSize: number;
    wasCompressed: boolean;
  } | null>(null);
  const objectPreviewUrlRef = useRef<string | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [productError, setProductError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [horecaCustomers, setHorecaCustomers] = useState<LoggedInUser[]>([]);
  const [isLoadingHorecaCustomers, setIsLoadingHorecaCustomers] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    void (async () => {
      const user = await getLoggedInUser();
      const currentAccountId = user?.id || "supplier";
      if (!isCurrent) return;
      setAccountId(currentAccountId);
      setUserRole(user?.userRole ?? null);

      try {
        const [categories, _profile, product] = await Promise.all([
          getSupplierCategories(currentAccountId),
          getSupplierProfile(currentAccountId),
          isNewProduct || !productId ? Promise.resolve(null) : getSupplierProduct(currentAccountId, productId),
        ]);
        if (!isCurrent) return;

        setCategoryOptions(
          categories.sort((first, second) => first.name.localeCompare(second.name)),
        );
        setCategoriesError(null);
        if (!isNewProduct && !product) {
          setProductError("__PRODUCT_NOT_FOUND__");
        } else if (product) {
          setTitle(product.name);
          setDescription(product.description);
          setCode(product.code ?? "");
          setCategoryIds(product.categoryIds || []);
          setStatus(product.status);
          setImagePreviewUrl(product.imageUrl ?? null);
          setSavedServerImageUrl(product.imageUrl ?? null);
          setSelectedImageFile(null);
          setImageRemoved(false);
          setImageMeta(null);
          setImageError(null);
          setCreatedAt(product.createdAt);
          setSellingOptions(
            product.sellingOptions.map((option) => ({
              id: option.id,
              quantity: String(option.quantity),
              unitType: option.unitType as PackageUnitType,
              piecesPerPackage: option.piecesPerPackage ? String(option.piecesPerPackage) : "",
              customUnit: option.customUnit ?? "",
              price: String(option.price),
              compareAtPrice: option.compareAtPrice ? String(option.compareAtPrice) : "",
              minimumOrderQuantity: String(option.minimumOrderQuantity),
              companyPrices: option.companyPrices,
            })),
          );
        }
      } catch {
        if (!isCurrent) return;
        setCategoriesError("__LOAD_CATEGORIES_ERROR__");
      } finally {
        if (isCurrent) {
          setIsLoadingCategories(false);
        }
      }

      try {
        const customers = await getHorecaUsers();
        if (isCurrent) {
          setHorecaCustomers(customers);
        }
      } catch {
        // ignore
      } finally {
        if (isCurrent) {
          setIsLoadingHorecaCustomers(false);
        }
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [isNewProduct, productId]);

  async function handleCategoryChange(nextValue: string | string[]) {
    const targetAccountId = accountId || "supplier";

    const nextValues = Array.isArray(nextValue) ? nextValue : [nextValue];
    try {
      const categoryIdsToSave = await Promise.all(
        nextValues.map(async (value) => {
          if (categoryOptions.some((category) => category.id === value)) return value;

          const category = await createSupplierCategory(targetAccountId, value);
          setCategoryOptions((currentCategories) =>
            currentCategories.some((current) => current.id === category.id)
              ? currentCategories
              : [...currentCategories, category].sort((first, second) =>
                  first.name.localeCompare(second.name),
                ),
          );
          return category.id;
        }),
      );
      const nextCategoryIds = [...new Set(categoryIdsToSave)];
      setCategoryIds(nextCategoryIds);
      const profile = await getSupplierProfile(targetAccountId);
      await saveSupplierProfile({
        ...profile,
        categoryIds: [...new Set([...profile.categoryIds, ...nextCategoryIds])],
      });
      setCategoriesError(null);
    } catch (cause) {
      setCategoriesError(
        cause instanceof Error ? cause.message : t("products.addCategoryError"),
      );
    }
  }

  useEffect(() => {
    return () => {
      if (objectPreviewUrlRef.current) {
        URL.revokeObjectURL(objectPreviewUrlRef.current);
        objectPreviewUrlRef.current = null;
      }
    };
  }, []);

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImageError(null);
    setIsCompressingImage(true);

    try {
      const processed = await compressProductImage(file);
      if (objectPreviewUrlRef.current) {
        URL.revokeObjectURL(objectPreviewUrlRef.current);
      }
      const nextPreviewUrl = URL.createObjectURL(processed.file);
      objectPreviewUrlRef.current = nextPreviewUrl;

      setSelectedImageFile(processed.file);
      setImageRemoved(false);
      setImagePreviewUrl(nextPreviewUrl);
      setImageMeta({
        originalSize: processed.originalSize,
        compressedSize: processed.compressedSize,
        wasCompressed: processed.wasCompressed,
      });
    } catch (error) {
      if (error instanceof ProductImageValidationError) {
        if (error.code === "INVALID_FORMAT") {
          setImageError(t("products.imageInvalidFormat"));
        } else if (error.code === "TOO_LARGE") {
          setImageError(t("products.imageTooLarge"));
        } else {
          setImageError(t("products.imageUploadError"));
        }
      } else {
        setImageError(t("products.imageUploadError"));
      }
    } finally {
      setIsCompressingImage(false);
    }
  }

  function removeImage() {
    if (objectPreviewUrlRef.current) {
      URL.revokeObjectURL(objectPreviewUrlRef.current);
      objectPreviewUrlRef.current = null;
    }
    setImagePreviewUrl(null);
    setSelectedImageFile(null);
    setImageMeta(null);
    setImageError(null);
    setImageRemoved(Boolean(savedServerImageUrl));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const targetAccountId = accountId || "supplier";
    if (!title.trim() || isCompressingImage) return;

    const hasInvalidOption = sellingOptions.some(
      (option) =>
        Number(option.quantity) <= 0 ||
        Number(option.price) < 0 ||
        (Boolean(option.compareAtPrice) && Number(option.compareAtPrice) <= Number(option.price)) ||
        Number(option.minimumOrderQuantity) <= 0 ||
        (option.unitType === "Package" && !isPositiveWholeNumber(option.piecesPerPackage)) ||
        (option.unitType === "Custom selling unit" && !option.customUnit.trim()),
    );
    if (sellingOptions.length === 0 || hasInvalidOption) {
      setSellingOptionsError(t("products.sellingOptionsInvalid"));
      return;
    }

    setSellingOptionsError(null);
    setProductError(null);
    setIsSaving(true);
    try {
      await saveSupplierProduct(
        {
          id: isNewProduct ? createSupplierProductId() : productId ?? createSupplierProductId(),
          accountId: targetAccountId,
          name: title.trim(),
          description: description.trim(),
          categoryIds,
          code: code.trim() || undefined,
          imageUrl: imageRemoved ? undefined : (savedServerImageUrl ?? undefined),
          status,
          createdAt: createdAt ?? new Date().toISOString().slice(0, 10),
          sellingOptions: sellingOptions.map((option) => ({
            id: option.id,
            quantity: Number(option.quantity),
            unitType: option.unitType,
            piecesPerPackage: option.unitType === "Package" ? Number(option.piecesPerPackage) : undefined,
            customUnit: option.unitType === "Custom selling unit" ? option.customUnit.trim() : undefined,
            price: Number(option.price),
            compareAtPrice: option.compareAtPrice ? Number(option.compareAtPrice) : undefined,
            minimumOrderQuantity: Number(option.minimumOrderQuantity),
            companyPrices: option.companyPrices,
          })),
        },
        {
          imageFile: selectedImageFile,
          removeImage: imageRemoved,
        },
      );
      navigate("/supplier/products");
    } catch (error) {
      setProductError(
        error instanceof Error && error.message
          ? error.message
          : t("products.saveProductError"),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function updateSellingOption(id: string, patch: Partial<SellingOptionDraft>) {
    setSellingOptions((currentOptions) =>
      currentOptions.map((option) =>
        option.id === id ? { ...option, ...patch } : option,
      ),
    );
    setSellingOptionsError(null);
  }

  function addSellingOption() {
    setSellingOptions((currentOptions) => [
      ...currentOptions,
      createSellingOption(`option-${Date.now()}`),
    ]);
  }

  const updateOptionCompanyPrices = useCallback(
    (optionId: string, companyPrices: IndividualPrice[]) => {
      setSellingOptions((currentOptions) =>
        currentOptions.map((option) =>
          option.id === optionId ? { ...option, companyPrices } : option,
        ),
      );
    },
    [],
  );

  return (
    <DashboardPageContent className="pb-10">
      <DashboardHeaderActions
        back={
          <Link
            to="/supplier/products"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6270] transition hover:text-[#22252e]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("products.backToProducts")}
          </Link>
        }
        actions={
          <>
            <Link
              to="/supplier/products"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#e6e8ee] bg-white px-5 py-2.5 text-center text-[13px] font-semibold text-[#3f4451] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa]"
            >
              {t("common.cancel")}
            </Link>
            <button
              type="submit"
              form="product-editor"
              disabled={isSaving || isCompressingImage}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-center text-[13px] font-semibold text-primary-content shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:brightness-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isSaving ? t("products.savingProduct") : isNewProduct ? t("dashboard.addProduct") : t("products.saveProduct")}
            </button>
          </>
        }
      />
      <form id="product-editor" onSubmit={handleSubmit} className="space-y-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {t("nav.products")} / {isNewProduct ? t("dashboard.addProduct") : t("products.saveProduct")}
          </p>
          <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.02em] text-[#22252e]">
            {isNewProduct ? t("dashboard.addProduct") : title || t("dashboard.addProduct")}
          </h1>
          <p className="mt-1 text-sm text-[#5e6270]">
            {t("products.productEditorSubtitle")}
          </p>
          {productError ? (
            <p role="alert" className="mt-3 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-sm font-medium text-[#dc2626]">
              {productError === "__PRODUCT_NOT_FOUND__"
                ? t("products.notFoundInCatalog")
                : productError}
            </p>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-6">
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="mb-6">
                <h2 className="text-[17px] font-bold text-[#22252e]">
                  {t("products.generalInfo")}
                </h2>
                <p className="mt-1 text-[13.5px] text-[#5e6270]">
                  {t("dashboard.addProductDesc")}
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="product-category"
                    className="mb-2 block text-[13px] font-semibold text-[#22252e]"
                  >
                    {t("products.category")}
                  </label>
                  <Select
                    id="product-category"
                    multiple
                    creatable
                    createLabel={(value) => `${t("common.add")} “${value}”`}
                    value={categoryIds}
                    onValueChange={handleCategoryChange}
                    disabled={isLoadingCategories}
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {getLocalizedCategoryName(category.name, t)}
                      </option>
                    ))}
                  </Select>
                  {categoriesError ? (
                    <p className="mt-2 text-sm text-[#dc2626]">
                      {categoriesError === "__LOAD_CATEGORIES_ERROR__"
                        ? t("products.loadCategoriesError")
                        : categoriesError}
                    </p>
                  ) : isLoadingCategories ? (
                    <p className="mt-2 text-xs text-[#5e6270]">
                      {t("products.loadingCategories")}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-[#5e6270]">
                      {t("products.productCategoriesDesc")}
                    </p>
                  )}
                </div>

                <Input
                  id="product-title"
                  label={t("products.productTitle")}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={t("products.productTitlePlaceholder")}
                  required
                />

                <Input
                  id="product-code"
                  label={t("products.skuCode")}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder={t("products.skuCodePlaceholder")}
                />

                <div>
                  <label
                    htmlFor="product-description"
                    className="mb-2 block text-[13px] font-semibold text-[#22252e]"
                  >
                    {t("products.productDescription")}
                  </label>
                  <textarea
                    id="product-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={t("products.productDescriptionPlaceholder")}
                    rows={5}
                    className="block w-full resize-y rounded-[12px] border border-[#e3e6ec] bg-white px-4 py-3 text-sm text-[#22252e] placeholder:text-[#8a8f9e] transition-[border-color,box-shadow] duration-200 hover:border-[#cfd5e2] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#22252e]">{t("products.sellingOptions")}</h2>
                  <p className="mt-1 text-[13.5px] text-[#5e6270]">{t("products.sellingOptionsSubdesc")}</p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <Package className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </div>

              <div className="space-y-4">
                {sellingOptions.map((option, index) => (
                  <div key={option.id} className="rounded-[20px] border border-[#e6e8ee] bg-[#f7f8fa]/70 p-4.5">
                    <div className="mb-3.5 flex items-center justify-between">
                      <p className="text-sm font-bold text-[#22252e]">{t("products.sellingOptionTitle", { index: index + 1 })}</p>
                      <button
                        type="button"
                        onClick={() => setSellingOptions((currentOptions) => currentOptions.filter((currentOption) => currentOption.id !== option.id))}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#8a8f9e] transition hover:bg-[#fef2f2] hover:text-[#dc2626]"
                        aria-label={t("products.removeSellingOption", { index: index + 1 })}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-[0.65fr_1.2fr_0.85fr_0.85fr_0.85fr]">
                      <Input id={`option-${option.id}-quantity`} label={t("common.quantity")} type="number" min="1" step="1" value={option.quantity} onChange={(event) => updateSellingOption(option.id, { quantity: event.target.value })} placeholder="1" required />
                      <div>
                        <label className="mb-2 block text-[13px] font-semibold text-[#22252e]" htmlFor={`option-${option.id}-unit`}>{t("products.unitType")}</label>
                        <Select id={`option-${option.id}-unit`} value={option.unitType} onValueChange={(value) => updateSellingOption(option.id, { unitType: (Array.isArray(value) ? value[0] : value) as PackageUnitType })}>
                          {packageUnitTypes.map((unitType) => (
                            <option key={unitType} value={unitType}>
                              {unitType === "Piece (հատ)" ? t("products.unitPiece") :
                               unitType === "Kilogram (կգ)" ? t("products.unitKilogram") :
                               unitType === "Gram (գ)" ? t("products.unitGram") :
                               unitType === "Liter (լ)" ? t("products.unitLiter") :
                               unitType === "Milliliter (մլ)" ? t("products.unitMilliliter") :
                               unitType === "Package" ? t("products.unitPackage") :
                               unitType === "Custom selling unit" ? t("products.unitCustom") : unitType}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Input id={`option-${option.id}-price`} label={`${t("common.price")} (${t("common.amd")})`} type="number" min="0" step="1" value={option.price} onChange={(event) => updateSellingOption(option.id, { price: event.target.value })} placeholder="0" required disabled={userRole === "SalesManager"} />
                      <Input id={`option-${option.id}-compare-at-price`} label={t("products.compareAtPrice")} type="number" min="0" step="1" value={option.compareAtPrice} onChange={(event) => updateSellingOption(option.id, { compareAtPrice: event.target.value })} placeholder={t("common.optional")} disabled={userRole === "SalesManager"} />
                      <Input id={`option-${option.id}-minimum-order`} label={t("products.minOrderQuantity")} type="number" min="1" step="1" value={option.minimumOrderQuantity} onChange={(event) => updateSellingOption(option.id, { minimumOrderQuantity: event.target.value })} placeholder="1" required />
                    </div>
                    {option.unitType === "Package" ? <Input id={`option-${option.id}-pieces-per-package`} label={t("products.piecesPerPackage")} type="number" min="1" step="1" inputMode="numeric" value={option.piecesPerPackage} onChange={(event) => updateSellingOption(option.id, { piecesPerPackage: event.target.value })} placeholder="12" required error={Boolean(option.piecesPerPackage) && !isPositiveWholeNumber(option.piecesPerPackage)} errorMessage={Boolean(option.piecesPerPackage) && !isPositiveWholeNumber(option.piecesPerPackage) ? t("products.positiveWholeNumberError") : undefined} containerClassName="mt-3" /> : null}
                    {option.unitType === "Custom selling unit" ? <Input id={`option-${option.id}-custom-unit`} label={t("products.customUnitName")} value={option.customUnit} onChange={(event) => updateSellingOption(option.id, { customUnit: event.target.value })} placeholder={t("products.customUnitPlaceholder")} containerClassName="mt-3" required /> : null}
                    <p className="mt-3 text-xs text-[#5e6270]">
                      {t("products.buyersSee")}{" "}
                      <span className="font-semibold text-[#22252e]">
                        {option.quantity || "—"}{" "}
                        {option.unitType === "Custom selling unit"
                          ? option.customUnit || t("products.customUnit")
                          : getLocalizedUnitName(option.unitType, t)}
                        {option.unitType === "Package" && option.piecesPerPackage
                          ? ` (${option.piecesPerPackage} ${t("products.pcsShort")})`
                          : ""}
                      </span>
                      {option.price ? ` — ${formatAmd(Number(option.price))}` : ""}
                      {option.compareAtPrice ? (
                        <>
                          <span className="mx-1.5 text-[#8a8f9e]">{t("products.wasPrice")}</span>
                          <span className="text-[#8a8f9e] line-through">{formatAmd(Number(option.compareAtPrice))}</span>
                        </>
                      ) : null}
                      <span className="ml-2">{t("products.minOrder")}: {option.minimumOrderQuantity || "—"} {t("common.units")}</span>
                    </p>
                    {userRole !== "SalesManager" && (
                      isLoadingHorecaCustomers ? (
                        <p className="mt-4 text-sm text-[#5e6270]">{t("common.loading")}</p>
                      ) : (
                        <IndividualPricesSection
                          resourceLabel={t("common.company")}
                          resourceLabelPlural={t("common.companies")}
                          title={t("products.companyPricesForOption")}
                          description={t("products.companyPricesForOptionDesc")}
                          variant="embedded"
                          idPrefix={`selling-option-${option.id}-company-price`}
                          resources={horecaCustomers.map((customer) => ({
                            id: customer.id,
                            label: customer.companyName,
                            description: "HoReCa",
                            originalPrice: Number(option.price) || 0,
                            imageUrl: "",
                          }))}
                          initialPrices={option.companyPrices}
                          resetKey={`${productId ?? ""}-${option.id}-${isNewProduct}`}
                          formatPrice={formatAmd}
                          showOriginalPriceInResourceSelection={false}
                          onPricesChange={(companyPrices) => updateOptionCompanyPrices(option.id, companyPrices)}
                        />
                      )
                    )}
                  </div>
                ))}
              </div>
              {sellingOptionsError ? <p role="alert" className="mt-3 text-sm text-[#dc2626]">{sellingOptionsError}</p> : null}
              <button
                type="button"
                onClick={addSellingOption}
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#c7dbfd] bg-[#eff6ff] px-4 py-2.5 text-center text-[13px] font-semibold text-primary transition hover:bg-[#dbeafe]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("products.addSellingOption")}
              </button>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#22252e]">
                    {t("products.productMedia")}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-[#5e6270]">
                    {t("products.productMediaDesc")}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <ImagePlus className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </div>

              {imagePreviewUrl ? (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa]">
                    <img
                      src={imagePreviewUrl}
                      alt={t("products.productMedia")}
                      className="aspect-4/3 w-full object-cover"
                    />
                    <div className="absolute right-3 top-3 flex items-center gap-2">
                      <label
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white/95 px-3 text-xs font-semibold text-[#22252e] shadow-[0_4px_12px_rgba(15,23,42,0.12)] transition hover:bg-[#eff6ff] hover:text-primary"
                        title={t("products.replaceProductImage")}
                      >
                        {isCompressingImage ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{t("products.replaceProductImage")}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          disabled={isCompressingImage}
                          onChange={handleImageChange}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={removeImage}
                        disabled={isCompressingImage}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#dc2626] shadow-[0_4px_12px_rgba(15,23,42,0.12)] transition hover:bg-[#fef2f2]"
                        aria-label={t("common.delete")}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {imageMeta ? (
                    <p className="text-xs font-medium text-[#5e6270]">
                      {imageMeta.wasCompressed
                        ? t("products.imageCompressedInfo", {
                            original: formatImageFileSize(imageMeta.originalSize),
                            compressed: formatImageFileSize(imageMeta.compressedSize),
                          })
                        : t("products.imageSizeInfo", {
                            size: formatImageFileSize(imageMeta.compressedSize),
                          })}
                    </p>
                  ) : null}
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-[#d6dae4] bg-[#f7f8fa] px-5 py-9 text-center transition hover:border-primary/50 hover:bg-[#eff6ff]/50">
                  {isCompressingImage ? (
                    <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <ImagePlus
                      className="h-7 w-7 text-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm font-semibold text-[#22252e]">
                    {isCompressingImage
                      ? t("products.compressingImage")
                      : t("products.uploadProductImage")}
                  </span>
                  <span className="text-xs text-[#5e6270]">
                    {t("products.productImageFormats")}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    disabled={isCompressingImage}
                    onChange={handleImageChange}
                  />
                </label>
              )}
              {imageError ? (
                <p
                  role="alert"
                  className="mt-3 rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2 text-xs font-medium text-[#dc2626]"
                >
                  {imageError}
                </p>
              ) : null}
            </section>

            <section className="rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#22252e]">
                    {t("common.status")}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-[#5e6270]">
                    {t("products.productStatusDesc")}
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
                  <ChevronDown className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </div>
              <label
                htmlFor="product-status"
                className="mb-2 block text-[13px] font-semibold text-[#22252e]"
              >
                {t("products.productStatus")}
              </label>
              <Select
                id="product-status"
                value={status}
                onValueChange={(value) =>
                  setStatus(
                    (typeof value === "string" ? value : value[0] ?? "Draft") as SupplierProductStatus,
                  )
                }
              >
                <option value="Active">{t("products.active")}</option>
                <option value="Draft">{t("products.draft")}</option>
                <option value="Unlisted">{t("products.unlisted")}</option>
                <option value="Inactive">{t("products.inactive")}</option>
              </Select>
              <div className="mt-6 border-t border-[#eef0f5] pt-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  {t("products.buyersSee")}
                </p>
                <div className="mt-3 overflow-hidden rounded-[18px] border border-[#e6e8ee] bg-[#f7f8fa] p-3.5">
                  <div className="flex items-center gap-3">
                    {imagePreviewUrl ? (
                      <img src={imagePreviewUrl} alt="" className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-[#e6e8ee]" />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-white text-[#8a8f9e] ring-1 ring-[#e6e8ee]">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#22252e]">
                        {title || t("products.productTitlePlaceholder")}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-primary tabular-nums">
                        {sellingOptions[0]?.price ? formatAmd(Number(sellingOptions[0].price)) : formatAmd(0)}
                        <span className="ml-1 font-normal text-[#5e6270]">
                          · {sellingOptions[0]?.quantity || "1"}{" "}
                          {sellingOptions[0]?.unitType === "Custom selling unit"
                            ? sellingOptions[0]?.customUnit || t("products.customUnit")
                            : sellingOptions[0]?.unitType
                              ? getLocalizedUnitName(sellingOptions[0].unitType, t)
                              : ""}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </form>
    </DashboardPageContent>
  );
}
