import { apiRequest } from "./http";
import {
  extractDictionaryItems,
  toDictionaryCategoryOption,
  toDictionaryRegionOption,
  type DictionaryCategoryOption,
  type DictionaryRegionOption,
} from "~/entities/dictonary";

export type { DictionaryCategoryOption, DictionaryRegionOption };

export type DictionaryUnitOption = {
  id: number;
  code: string;
  name: string;
  symbol: string;
};

import { getResource, getStoredLanguage, type Language } from "~/shared/lib/i18n";

function getDefaultCategories(langId: number): DictionaryCategoryOption[] {
  const lang: Language = langId === 1 ? "hy" : langId === 3 ? "ru" : "en";
  const cats = getResource(lang).categories;
  return [
    { id: 1, name: cats.dairy },
    { id: 2, name: cats.meat },
    { id: 3, name: cats.produce },
    { id: 4, name: cats.beverages },
    { id: 5, name: cats.bakery },
    { id: 6, name: cats.groceries },
    { id: 7, name: cats.frozen },
    { id: 8, name: cats.packaging },
  ];
}

export async function getDictionaryCategories(langId?: number): Promise<DictionaryCategoryOption[]> {
  const effectiveLangId =
    langId ?? (getStoredLanguage() === "hy" ? 1 : getStoredLanguage() === "ru" ? 3 : 2);
  try {
    const query = new URLSearchParams({ langId: String(effectiveLangId) });
    const payload = await apiRequest<unknown>(
      `/api/Dictionary/categories?${query.toString()}`,
    );

    const categories = extractDictionaryItems(payload)
      .map((item) => toDictionaryCategoryOption(item, effectiveLangId))
      .filter((option): option is DictionaryCategoryOption => Boolean(option));

    return categories.length > 0 ? categories : getDefaultCategories(effectiveLangId);
  } catch {
    return getDefaultCategories(effectiveLangId);
  }
}

export async function getDictionaryRegions(langId?: number): Promise<DictionaryRegionOption[]> {
  const effectiveLangId =
    langId ?? (getStoredLanguage() === "hy" ? 1 : getStoredLanguage() === "ru" ? 3 : 2);
  const query = new URLSearchParams({ langId: String(effectiveLangId) });
  const payload = await apiRequest<unknown>(
    `/api/Dictionary/regions?${query.toString()}`,
  );

  const regions = extractDictionaryItems(payload)
    .map((item) => toDictionaryRegionOption(item, effectiveLangId))
    .filter((option): option is DictionaryRegionOption => Boolean(option));

  return regions;
}

export async function getDictionaryUnits(): Promise<DictionaryUnitOption[]> {
  const res = await apiRequest<DictionaryUnitOption[]>("/api/Dictionary/units", {
    method: "GET",
  });
  return Array.isArray(res) ? res : [];
}

export async function getDictionarySellingUnits(): Promise<DictionaryUnitOption[]> {
  const res = await apiRequest<DictionaryUnitOption[]>("/api/Dictionary/selling-units", {
    method: "GET",
  });
  return Array.isArray(res) ? res : [];
}

export async function createCustomRegion(name: string): Promise<unknown> {
  const query = new URLSearchParams({ name });
  return apiRequest<unknown>(`/api/Dictionary/custom-region?${query.toString()}`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export type CreatedCategoryResponse = {
  id: number;
  name: string;
  parentId?: number | null;
};

export async function createCustomCategory(
  name: string,
  supplierId?: string,
): Promise<CreatedCategoryResponse> {
  const query = new URLSearchParams({ name });
  if (supplierId) query.set("supplierId", supplierId);
  return apiRequest<CreatedCategoryResponse>(
    `/api/Dictionary/custom-category?${query.toString()}`,
    {
      method: "POST",
      body: JSON.stringify({ name, supplierId }),
    },
  );
}
