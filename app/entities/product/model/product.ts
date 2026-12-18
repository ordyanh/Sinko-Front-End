import {
  formatLocalizedCurrency,
  getLocalizedUnitName,
  getResource,
  getStoredLanguage,
  type Language,
  type TranslateFn,
} from "~/shared/lib/i18n";

export type MarketplaceProduct = {
  id: string;
  supplierId?: string;
  title: string;
  price: number;
  unit: string;
  supplier: string;
  category: string;
  image: string;
  salePercentage?: number;
  sellingOptions?: MarketplaceSellingOption[];
};

export type MarketplaceSellingOption = {
  id: string;
  quantity: number;
  unitType: string;
  /** Individual pieces in one package. Present only when unitType is Package. */
  piecesPerPackage?: number;
  price: number;
  /** Minimum number of this selling unit a buyer may order. */
  minimumOrderQuantity: number;
};

export type MarketplaceCartLine = {
  product: MarketplaceProduct;
  option: MarketplaceSellingOption;
  quantity: number;
};

export type MarketplaceCartSupplierGroup = {
  supplier: string;
  lines: MarketplaceCartLine[];
  itemCount: number;
  total: number;
};

export const marketplaceProducts: MarketplaceProduct[] = [];

export function formatMarketplacePrice(value: number, language?: Language) {
  return formatLocalizedCurrency(value, language);
}

export function hasMarketplaceSale(product: MarketplaceProduct) {
  return (product?.salePercentage ?? 0) >= 5;
}

export function getMarketplaceProductPrice(product: MarketplaceProduct) {
  const options = getMarketplaceSellingOptions(product);
  if (!options || options.length === 0) return product?.price ?? 0;
  return getMarketplaceSellingOptionPrice(product, options[0]);
}

export function getMarketplaceSellingOptions(product: MarketplaceProduct): MarketplaceSellingOption[] {
  if (product?.sellingOptions?.length) {
    return product.sellingOptions;
  }
  const rawUnit = typeof product?.unit === "string" ? product.unit : "unit";
  return [
    {
      id: "default",
      quantity: 1,
      unitType: rawUnit.replace(/^per /, ""),
      price: product?.price ?? 0,
      minimumOrderQuantity: 1,
    },
  ];
}

function fallbackTranslate(path: string, params?: Record<string, string | number>): string {
  const res = getResource(getStoredLanguage()) as Record<string, any>;
  let cur: any = res;
  for (const part of path.split(".")) {
    cur = cur?.[part];
  }
  let text = typeof cur === "string" ? cur : path;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`{${k}}`, "g"), String(v));
    }
  }
  return text;
}

export function getMarketplaceOptionLabel(
  option?: MarketplaceSellingOption,
  t?: TranslateFn,
): string {
  if (!option) return "";
  const tr: TranslateFn = t ?? ((p, f) => fallbackTranslate(p, typeof f === "object" ? f as Record<string, string | number> : undefined));
  const unitLabel = getLocalizedUnitName(option.unitType ?? "unit", tr);
  const packageQuantity =
    option.unitType === "Package" && option.piecesPerPackage
      ? ` (${option.piecesPerPackage} ${tr("products.pcsShort")})`
      : "";
  return `${option.quantity ?? 1} ${unitLabel}${packageQuantity}`;
}

export function getMarketplaceMinimumOrderLabel(
  option?: MarketplaceSellingOption,
  t?: TranslateFn,
): string {
  const tr: TranslateFn = t ?? ((p, f) => fallbackTranslate(p, typeof f === "object" ? f as Record<string, string | number> : undefined));
  const minimum = option?.minimumOrderQuantity ?? 1;
  const unitLabel = minimum === 1 ? tr("common.unit") : tr("common.units");
  return tr("products.minOrderShort", { count: minimum, unit: unitLabel });
}

export function getMarketplaceSellingOptionPrice(
  product: MarketplaceProduct,
  option?: MarketplaceSellingOption,
): number {
  if (!option) return product?.price ?? 0;
  if (!hasMarketplaceSale(product)) return option.price ?? 0;

  return Math.round((option.price ?? 0) * (1 - (product?.salePercentage ?? 0) / 100));
}

export function groupMarketplaceCartLinesBySupplier(
  lines: MarketplaceCartLine[],
) {
  return lines.reduce<MarketplaceCartSupplierGroup[]>((groups, line) => {
    const group = groups.find(
      ({ supplier }) => supplier === line.product.supplier,
    );
    const lineTotal =
      getMarketplaceSellingOptionPrice(line.product, line.option) * line.quantity;

    if (group) {
      group.lines.push(line);
      group.itemCount += line.quantity;
      group.total += lineTotal;
      return groups;
    }

    groups.push({
      supplier: line.product.supplier,
      lines: [line],
      itemCount: line.quantity,
      total: lineTotal,
    });
    return groups;
  }, []);
}
