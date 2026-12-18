import type {
  DictionaryCategoryOption,
  DictionaryRegionOption,
} from "../model/dictonary";

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

export const extractDictionaryItems = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!isRecord(payload)) {
    return [];
  }

  const candidates = [
    payload.data,
    payload.items,
    payload.result,
    payload.value,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
};

const getNameFromNames = (value: unknown, langId?: number): string | null => {
  if (!isRecord(value)) {
    return null;
  }

  const preferredKeys =
    langId === 1
      ? ["1", "hy", "2", "en", "3", "ru"]
      : langId === 3
        ? ["3", "ru", "2", "en", "1", "hy"]
        : ["2", "en", "1", "hy", "3", "ru"];

  for (const key of preferredKeys) {
    const entry = value[key];

    if (typeof entry === "string" && entry.trim()) {
      return entry.trim();
    }
  }

  const first = Object.values(value).find(
    (entry) => typeof entry === "string" && entry.trim(),
  );

  return typeof first === "string" ? first.trim() : null;
};

export const toDictionaryCategoryOption = (
  item: unknown,
  langId?: number,
): DictionaryCategoryOption | null => {
  if (!isRecord(item)) {
    return null;
  }

  const idCandidate = item.id ?? item.categoryId ?? item.value;
  const numericId = Number(idCandidate);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const directNameCandidates = [item.name, item.label, item.title, item.text];
  const directName = directNameCandidates.find(
    (candidate) => typeof candidate === "string" && candidate.trim(),
  );

  const normalizedName =
    getNameFromNames(item.names, langId) ??
    (typeof directName === "string" ? directName.trim() : null);

  if (!normalizedName) {
    return null;
  }

  return {
    id: numericId,
    name: normalizedName,
  };
};

export const toDictionaryRegionOption = (
  item: unknown,
  langId?: number,
): DictionaryRegionOption | null => {
  if (!isRecord(item)) {
    return null;
  }

  const idCandidate = item.id ?? item.regionId ?? item.value;
  const numericId = Number(idCandidate);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const directNameCandidates = [item.name, item.label, item.title, item.text];
  const directName = directNameCandidates.find(
    (candidate) => typeof candidate === "string" && candidate.trim(),
  );

  const normalizedName =
    getNameFromNames(item.names, langId) ??
    (typeof directName === "string" ? directName.trim() : null);

  if (!normalizedName) {
    return null;
  }

  return {
    id: numericId,
    name: normalizedName,
  };
};
