import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Check, Search, SlidersHorizontal, UsersRound } from "lucide-react";
import Modal from "~/shared/ui/modal";
import { useTranslation } from "~/shared/lib/i18n";

export type IndividualPriceResource = {
  id: string;
  label: string;
  originalPrice: number;
  imageUrl: string;
  description?: string;
};

export type IndividualPrice = {
  resourceId: string;
  individualPrice: number;
};

type IndividualPriceFormValues = {
  prices: IndividualPrice[];
};

type IndividualPricesSectionProps = {
  resourceLabel: string;
  resourceLabelPlural: string;
  resources: IndividualPriceResource[];
  initialPrices?: IndividualPrice[];
  resetKey: string;
  formatPrice: (value: number) => string;
  showOriginalPriceInResourceSelection?: boolean;
  title?: string;
  description?: string;
  variant?: "default" | "embedded";
  idPrefix?: string;
  onPricesChange?: (prices: IndividualPrice[]) => void;
};

function getInitialPrices(
  resources: IndividualPriceResource[],
  initialPrices: IndividualPrice[],
) {
  const resourceIds = new Set(resources.map((resource) => resource.id));

  return initialPrices.filter((price) => resourceIds.has(price.resourceId));
}

export default function IndividualPricesSection({
  resourceLabel,
  resourceLabelPlural,
  resources,
  initialPrices = [],
  resetKey,
  formatPrice,
  showOriginalPriceInResourceSelection = true,
  title,
  description,
  variant = "default",
  idPrefix = "individual-price",
  onPricesChange,
}: IndividualPricesSectionProps) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? t("common.individualPrices");
  const resolvedDescription =
    description ?? t("common.overridePriceDesc", { target: resourceLabelPlural });
  const isCompanyTarget =
    resourceLabelPlural === t("common.companies") ||
    resourceLabelPlural.toLowerCase().includes("compan") ||
    resourceLabelPlural.toLowerCase().includes("client") ||
    resourceLabelPlural.toLowerCase().includes("customer");
  const [prices, setPrices] = useState<IndividualPrice[]>(() =>
    getInitialPrices(resources, initialPrices),
  );
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [resourceSearch, setResourceSearch] = useState("");
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>(
    () => getInitialPrices(resources, initialPrices).map((price) => price.resourceId),
  );
  const { control, getValues, register, reset } =
    useForm<IndividualPriceFormValues>({
      defaultValues: { prices },
    });
  const { fields } = useFieldArray({
    control,
    name: "prices",
    keyName: "fieldId",
  });
  const watchedPrices = useWatch({ control, name: "prices" });
  const onPricesChangeRef = useRef(onPricesChange);

  useEffect(() => {
    onPricesChangeRef.current = onPricesChange;
  }, [onPricesChange]);

  useEffect(() => {
    onPricesChangeRef.current?.(
      (watchedPrices ?? []).map((price) => ({
        resourceId: price.resourceId,
        individualPrice: Number(price.individualPrice) || 0,
      })),
    );
  }, [watchedPrices]);

  const resourcesById = useMemo(
    () => new Map(resources.map((resource) => [resource.id, resource])),
    [resources],
  );

  useEffect(() => {
    const nextPrices = getInitialPrices(resources, initialPrices);
    setPrices(nextPrices);
    setSelectedResourceIds(nextPrices.map((price) => price.resourceId));
  }, [resetKey]);

  useEffect(() => {
    reset({ prices });
  }, [prices, reset]);

  const hasPrices = prices.length > 0;
  const normalizedResourceSearch = resourceSearch.trim().toLowerCase();
  const filteredResources = resources.filter((resource) =>
    [resource.label, resource.description ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(normalizedResourceSearch),
  );

  function openSelector() {
    setSelectedResourceIds(prices.map((price) => price.resourceId));
    setResourceSearch("");
    setIsSelectorOpen(true);
  }

  function toggleResource(resourceId: string) {
    setSelectedResourceIds((currentIds) =>
      currentIds.includes(resourceId)
        ? currentIds.filter((id) => id !== resourceId)
        : [...currentIds, resourceId],
    );
  }

  function applyResourceSelection() {
    const currentPrices = new Map(
      getValues("prices").map((price) => [price.resourceId, price.individualPrice]),
    );

    setPrices(
      selectedResourceIds.flatMap((resourceId) => {
        const resource = resourcesById.get(resourceId);
        if (!resource) return [];

        return [
          {
            resourceId,
            individualPrice:
              currentPrices.get(resourceId) ?? resource.originalPrice,
          },
        ];
      }),
    );
    setIsSelectorOpen(false);
  }

  return (
    <section
      className={
        variant === "embedded"
          ? "mt-4 rounded-[18px] border border-[#e6e8ee] bg-white p-4"
          : "rounded-[24px] border border-[#e6e8ee] bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-7"
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className={variant === "embedded" ? "text-sm font-bold text-[#22252e]" : "text-[17px] font-bold text-[#22252e]"}>
            {resolvedTitle}
          </h2>
          <p className="mt-1 text-[13px] text-[#5e6270]">
            {resolvedDescription}
          </p>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-primary">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      {hasPrices ? (
        <>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={openSelector}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-xs font-semibold text-[#22252e] transition hover:border-primary/40 hover:bg-[#eff6ff] hover:text-primary"
            >
              <UsersRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t("common.changeSelection")}
            </button>
          </div>

          <div className="mt-3.5 overflow-x-auto rounded-[16px] border border-[#e6e8ee]">
            <table className="w-full min-w-[38rem] border-collapse text-left text-sm">
              <thead className="bg-[#f7f8fa] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e6270]">
                <tr>
                  <th className="px-4 py-3">{resourceLabel}</th>
                  <th className="px-4 py-3">{t("common.originalPrice")}</th>
                  <th className="px-4 py-3">{t("common.individualPrice")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0f5] text-[#3f4451]">
                {fields.map((price, index) => {
                  const resource = resourcesById.get(price.resourceId);
                  if (!resource) return null;

                  return (
                    <tr key={price.fieldId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#22252e]">{resource.label}</p>
                        {resource.description ? (
                          <p className="mt-0.5 text-xs text-[#5e6270]">
                            {resource.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-[#5e6270] tabular-nums">
                        {formatPrice(resource.originalPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`${idPrefix}-${price.resourceId}`}>
                          {t("common.individualPrice")}: {resource.label}
                        </label>
                        <input
                          id={`${idPrefix}-${price.resourceId}`}
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          className="w-36 rounded-[10px] border border-[#e3e6ec] bg-white px-3 py-2 text-sm font-semibold text-[#22252e] transition hover:border-[#cfd5e2] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                          {...register(`prices.${index}.individualPrice`, {
                            valueAsNumber: true,
                            min: 0,
                          })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={openSelector}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-[16px] border border-dashed border-[#d6dae4] bg-[#f7f8fa] px-4 py-4.5 text-[13px] font-semibold text-[#3f4451] transition hover:border-primary/40 hover:bg-[#eff6ff]/60 hover:text-primary"
        >
          <UsersRound className="h-4 w-4" aria-hidden="true" />
          {t("common.selectToSetPrices", { target: resourceLabelPlural })}
        </button>
      )}

      <Modal
        isOpen={isSelectorOpen}
        title={isCompanyTarget ? t("common.selectCustomers") : t("common.selectProducts")}
        description={t("common.chooseItemsNeedPrice", { target: resourceLabelPlural })}
        onClose={() => setIsSelectorOpen(false)}
        size="md"
      >
        <div className="space-y-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <label
                htmlFor={`${idPrefix}-search`}
                className="text-sm font-semibold text-[#22252e]"
              >
                {resourceLabelPlural}
              </label>
              <span className="rounded-full bg-[#eff6ff] px-2.5 py-1 text-xs font-bold text-primary">
                {selectedResourceIds.length}
              </span>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8f9e]"
                aria-hidden="true"
              />
              <input
                id={`${idPrefix}-search`}
                type="search"
                value={resourceSearch}
                onChange={(event) => setResourceSearch(event.target.value)}
                placeholder={t("common.search")}
                className="w-full rounded-full border border-[#e3e6ec] bg-[#f7f8fa] py-2.5 pl-10 pr-4 text-sm text-[#22252e] placeholder:text-[#8a8f9e] transition focus:border-primary focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/15"
              />
            </div>
          </div>

          {filteredResources.length > 0 ? (
            <ul className="max-h-80 divide-y divide-[#eef0f5] overflow-y-auto rounded-[18px] border border-[#e6e8ee] bg-white">
              {filteredResources.map((resource) => {
                const isSelected = selectedResourceIds.includes(resource.id);

                return (
                  <li key={resource.id}>
                    <label
                      className={`flex cursor-pointer items-center gap-3 px-4 py-3.5 transition ${
                        isSelected ? "bg-[#eff6ff]/70" : "hover:bg-[#f7f8fa]"
                      }`}
                    >
                      {resource.imageUrl ? (
                        <img
                          src={resource.imageUrl}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-[12px] object-cover ring-1 ring-[#e6e8ee]"
                        />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#eff6ff] text-xs font-bold text-primary ring-1 ring-[#c7dbfd]">
                          {resource.label.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#22252e]">
                          {resource.label}
                        </span>
                        {resource.description ? (
                          <span className="mt-0.5 block truncate text-xs text-[#5e6270]">
                            {resource.description}
                          </span>
                        ) : null}
                      </span>
                      {showOriginalPriceInResourceSelection ? (
                        <span className="hidden text-sm font-medium text-[#5e6270] tabular-nums sm:block">
                          {formatPrice(resource.originalPrice)}
                        </span>
                      ) : null}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleResource(resource.id)}
                        className="h-5 w-5 shrink-0 rounded border-[#d6dae4] text-primary focus:ring-4 focus:ring-primary/15"
                        aria-label={`${t("common.select")}: ${resource.label}`}
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-[18px] border border-dashed border-[#d6dae4] bg-[#f7f8fa] px-4 py-8 text-center text-sm text-[#5e6270]">
              {t("common.noResults")}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#eef0f5] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsSelectorOpen(false)}
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#e6e8ee] bg-white px-5 py-2 text-center text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa]"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={applyResourceSelection}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2 text-center text-sm font-semibold text-primary-content transition hover:brightness-95"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t("common.saveSelection")}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
