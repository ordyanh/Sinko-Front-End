import {
  DEFAULT_LANGUAGE,
  getBackendLangId,
  getLocaleForLanguage,
  getStoredLanguage,
  I18nProvider,
  LANGUAGE_STORAGE_KEY,
  useTranslation,
} from "./i18n-context";
import { getResource, resources } from "./resources";
import type { Language, TranslationResources } from "./types";

export {
  DEFAULT_LANGUAGE,
  getBackendLangId,
  getLocaleForLanguage,
  getResource,
  getStoredLanguage,
  I18nProvider,
  LANGUAGE_STORAGE_KEY,
  resources,
  useTranslation,
};
export type { Language, TranslationResources };

export type TranslateFn = (
  path: string,
  fallbackOrParams?: string | Record<string, string | number | undefined | null>,
  params?: Record<string, string | number | undefined | null>,
) => string;

function resolveLanguage(language?: Language): Language {
  return language ?? getStoredLanguage();
}

export function formatLocalizedCurrency(
  value: number,
  language?: Language,
): string {
  const num = typeof value === "number" && !Number.isNaN(value) ? value : 0;
  const lang = resolveLanguage(language);
  const suffix = getResource(lang).common.amd;
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(num);
  return `${formatted} ${suffix}`;
}

export function formatLocalizedDate(
  date?: string | Date | null,
  language?: Language,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  if (!date) return "—";
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  const locale = getLocaleForLanguage(resolveLanguage(language));
  return new Intl.DateTimeFormat(locale, options).format(parsed);
}

export function formatLocalizedDateTime(
  date?: string | Date | null,
  language?: Language,
): string {
  if (!date) return "—";
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  const locale = getLocaleForLanguage(resolveLanguage(language));
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function getLocalizedOrderStatus(
  status: string,
  t: TranslateFn,
  perspective: "supplier" | "horeca" = "supplier",
): string {
  switch (status) {
    case "New":
      return perspective === "horeca"
        ? t("orders.statusAwaitingOffer")
        : t("orders.statusNew");
    case "Waiting for restaurant confirmation":
      return perspective === "horeca"
        ? t("orders.statusNeedsReview")
        : t("orders.statusWaitingConfirmation");
    case "Confirmed":
      return t("orders.statusConfirmed");
    case "Preparing":
      return t("orders.statusPreparing");
    case "Shipped":
      return t("orders.statusShipped");
    case "Delivered":
      return t("orders.statusDelivered");
    case "Cancelled":
      return t("orders.statusCancelled");
    case "Rejected":
      return perspective === "horeca"
        ? t("orders.statusChangesRequested")
        : t("orders.statusRejected");
    default:
      return status;
  }
}

export function getLocalizedEmployeeRole(role: string, t: TranslateFn): string {
  const normalized = role.trim().toLowerCase().replace(/[\s_-]+/g, "");
  switch (normalized) {
    case "admin":
      return t("employees.roleAdmin");
    case "superadmin":
      return t("employees.roleSuperAdmin");
    case "courier":
      return t("employees.roleCourier");
    case "salesmanager":
      return t("employees.roleSalesManager");
    case "purchasingemployee":
      return t("employees.rolePurchasingEmployee");
    case "warehousemanager":
      return t("employees.roleWarehouseManager");
    case "deliverymanager":
      return t("employees.roleDeliveryManager");
    case "accountant":
      return t("employees.roleAccountant");
    case "financemanager":
      return t("employees.roleFinanceManager");
    case "customersupport":
      return t("employees.roleCustomerSupport");
    default:
      return role;
  }
}

const REGION_KEY_MAP: Record<string, string> = {
  ajapnyak: "regions.ajapnyak",
  ачапняк: "regions.ajapnyak",
  "աջափնյակ": "regions.ajapnyak",
  arabkir: "regions.arabkir",
  арабкир: "regions.arabkir",
  "արաբկիր": "regions.arabkir",
  avan: "regions.avan",
  аван: "regions.avan",
  "ավան": "regions.avan",
  davtashen: "regions.davtashen",
  давташен: "regions.davtashen",
  "դավթաշեն": "regions.davtashen",
  erebuni: "regions.erebuni",
  эребуни: "regions.erebuni",
  "էրեբունի": "regions.erebuni",
  "kanaker-zeytun": "regions.kanakerZeytun",
  kanakerzeytun: "regions.kanakerZeytun",
  "канакер-зейтун": "regions.kanakerZeytun",
  "քանաքեռ-զեյթուն": "regions.kanakerZeytun",
  kentron: "regions.kentron",
  кентрон: "regions.kentron",
  "կենտրոն": "regions.kentron",
  "malatia-sebastia": "regions.malatiaSebastia",
  malatiasebastia: "regions.malatiaSebastia",
  "малатия-себастия": "regions.malatiaSebastia",
  "մալաթիա-սեբաստիա": "regions.malatiaSebastia",
  "nork-marash": "regions.norkMarash",
  norkmarash: "regions.norkMarash",
  "норк-мараш": "regions.norkMarash",
  "նորք-մարաշ": "regions.norkMarash",
  "nor nork": "regions.norNork",
  nornork: "regions.norNork",
  "нор-норк": "regions.norNork",
  "нор норк": "regions.norNork",
  "նոր նորք": "regions.norNork",
  nubarashen: "regions.nubarashen",
  нубарашен: "regions.nubarashen",
  "նուբարաշեն": "regions.nubarashen",
  shengavit: "regions.shengavit",
  шенгавит: "regions.shengavit",
  "շենգավիթ": "regions.shengavit",
  yerevan: "common.yerevan",
  ереван: "common.yerevan",
  "երևան": "common.yerevan",
  "not assigned": "common.notAssigned",
};

export function getLocalizedRegion(region: string, t: TranslateFn): string {
  if (!region) return region;
  const key = REGION_KEY_MAP[region.trim().toLowerCase()];
  return key ? t(key) : region;
}

export function getLocalizedActivityType(
  activity: string,
  t: TranslateFn,
): string {
  switch (activity.trim().toLowerCase()) {
    case "hotel":
    case "отель":
    case "հյուրանոց":
      return t("activities.hotel");
    case "restaurant":
    case "ресторан":
    case "ռեստորան":
      return t("activities.restaurant");
    case "cafe":
    case "кафе":
    case "սրճարան":
      return t("activities.cafe");
    case "other":
    case "другое":
    case "այլ":
      return t("activities.other");
    case "horeca":
      return "HoReCa";
    default:
      return activity;
  }
}

export function getLocalizedCategoryName(
  category: string,
  t: TranslateFn,
): string {
  const lower = category.trim().toLowerCase();
  if (!lower) return category;
  if (lower.startsWith("dairy") || lower.includes("կաթնամթերք") || lower.startsWith("молочн")) return t("categories.dairy");
  if (lower.startsWith("meat") || lower.includes("միս և թռչնամիս") || lower.startsWith("мясо")) return t("categories.meat");
  if (lower === "produce" || lower.startsWith("produce &") || lower.includes("բանջարեղեն և մրգեր") || lower.startsWith("овощи и фрукты")) {
    return t("categories.produce");
  }
  if (lower.startsWith("beverages") || lower.includes("խմիչքներ") || lower.startsWith("напитки")) return t("categories.beverages");
  if (lower.startsWith("bakery") || lower.includes("հացաբուլկեղեն") || lower.startsWith("выпечка")) return t("categories.bakery");
  if (lower.startsWith("groceries") || lower.includes("նպարեղեն և համեմունքներ") || lower.startsWith("бакалея")) return t("categories.groceries");
  if (lower.startsWith("frozen") || lower.includes("սառեցված սնունդ") || lower.startsWith("заморожен")) return t("categories.frozen");
  if (lower.startsWith("packaging") || lower.includes("փաթեթավորում") || lower.startsWith("упаковка")) return t("categories.packaging");
  if (lower === "general" || lower === "общее" || lower === "ընդհանուր") return t("categories.general");
  if (lower === "uncategorized" || lower === "без категории" || lower === "առանց կատեգորիայի") return t("products.noCategory");
  return category;
}

export function getLocalizedUnitName(unit: string, t: TranslateFn): string {
  const raw = unit.trim();
  const lower = raw.toLowerCase();
  if (!lower) return t("common.unit");
  if (lower === "piece (հատ)" || lower === "piece" || lower === "pieces" || lower === "pcs" || lower === "հատ" || lower === "шт" || lower === "шт.") {
    return t("products.unitPieceShort");
  }
  if (lower === "kilogram (կգ)" || lower === "kilogram" || lower === "kg" || lower === "կգ" || lower === "кг") {
    return t("products.unitKgShort");
  }
  if (lower === "gram (գ)" || lower === "gram" || lower === "g" || lower === "գ" || lower === "գր" || lower === "г") {
    return t("products.unitGramShort");
  }
  if (lower === "liter (լ)" || lower === "liter" || lower === "litre" || lower === "l" || lower === "լ" || lower === "л") {
    return t("products.unitLiterShort");
  }
  if (lower === "milliliter (մլ)" || lower === "milliliter" || lower === "ml" || lower === "մլ" || lower === "мл") {
    return t("products.unitMlShort");
  }
  if (lower === "package" || lower === "pack" || lower === "box" || lower === "փաթեթ" || lower === "упаковка") {
    return t("products.unitPackageShort");
  }
  if (lower === "unit" || lower === "units") {
    return t("common.unit");
  }
  if (lower === "custom selling unit" || lower === "custom unit") {
    return t("products.customUnit");
  }
  return raw;
}

export function getLocalizedOrderEventLabel(
  label: string,
  t: TranslateFn,
): string {
  switch (label.trim().toLowerCase()) {
    case "order placed":
      return t("orders.eventPlaced");
    case "offer accepted":
      return t("orders.eventOfferAccepted");
    case "changes sent back":
      return t("orders.eventChangesSent");
    case "order cancelled":
      return t("orders.eventCancelled");
    case "order approved":
      return t("orders.eventApproved");
    default:
      return label;
  }
}

const VALIDATION_MESSAGE_TO_KEY: Record<string, string> = {
  "Company name is required.": "validation.companyNameRequired",
  "Organization name is required.": "validation.orgNameRequired",
  "Email is required.": "validation.emailRequired",
  "Email address is required.": "validation.emailRequired",
  "Enter a valid email address.": "validation.emailInvalid",
  "Phone number is required.": "validation.phoneRequired",
  "Must be a valid Armenian phone number (+374 XX XXXXXX).": "validation.phoneInvalid",
  "Address is required.": "validation.addressRequired",
  "Company address is required.": "validation.addressRequired",
  "Tax code is required.": "validation.taxCodeRequired",
  "HVHH is required.": "validation.taxCodeRequired",
  "Enter a valid tax code.": "validation.taxCodeInvalid",
  "Enter a valid tax code (8-10 digits).": "validation.taxCodeSupplierInvalid",
  "Type of activity is required.": "validation.activityTypeRequired",
  "Describe your type of activity.": "validation.activityTypeDescribe",
  "Select at least one product category.": "validation.categoryRequired",
  "Password must be at least 8 characters.": "validation.passwordMin8",
  "Confirm your password.": "validation.confirmPasswordRequired",
  "Passwords do not match.": "validation.passwordsMismatch",
  "First name is required.": "validation.firstNameRequired",
  "Last name is required.": "validation.lastNameRequired",
  "Role is required.": "validation.roleRequired",
  "Location is required.": "validation.locationRequired",
  "Start date is required.": "validation.startDateRequired",
  "End date is required.": "validation.endDateRequired",
  "End date must be on or after the start date.": "validation.endDateAfterStart",
  "Product categories are required.": "validation.productCategoriesRequired",
  "Service areas are required.": "validation.serviceAreasRequired",
  "Address name must be 80 characters or fewer.": "validation.addressNameMax80",
  "Full address is required.": "validation.fullAddressRequired",
  "Contact person is required.": "validation.contactPersonRequired",
  "Enter a positive whole number.": "products.positiveWholeNumberError",
  "Please check the form and try again.": "validation.checkFormTryAgain",
  "A verification code was sent to your email. Enter it to complete registration.": "validation.verificationCodeSent",
  "A verification code was sent to your email. Enter it to activate the supplier account.": "validation.verificationCodeSentSupplier",
  "We could not complete HoReCa registration.": "validation.horecaRegisterFailed",
  "We could not complete supplier registration.": "settings.supplierRegisterError",
  "Email and verification code are required.": "validation.emailAndCodeRequired",
  "Enter an email address before requesting a new code.": "settings.resendEmailRequired",
  "A new verification code has been sent.": "validation.newVerificationCodeSent",
  "Unknown submission intent.": "validation.unknownSubmissionIntent",
  "Failed to load categories. Please try again.": "validation.loadCategoriesFailed",
  "Failed to load regions. Please try again.": "validation.loadRegionsFailed",
  "An employee with this email address already exists.": "validation.employeeEmailExists",
  "Category name is required.": "validation.categoryNameRequired",
  "Promotion must contain at least one selected product.": "validation.promotionMinProduct",
  "Address, contact person, and contact phone are required.": "validation.deliveryFieldsRequired",
  "This delivery address does not belong to your company.": "validation.deliveryAddressWrongCompany",
  "You need to be signed in as a HoReCa account to manage delivery addresses.": "validation.signInHorecaDelivery",
};

export function translateValidationMessage(
  message: string | undefined,
  t: TranslateFn,
): string | undefined {
  if (!message) return message;
  const key = VALIDATION_MESSAGE_TO_KEY[message.trim()];
  if (key) return t(key);
  if (
    message.startsWith("validation.") ||
    message.startsWith("products.") ||
    message.startsWith("settings.")
  ) {
    return t(message);
  }
  return message;
}
