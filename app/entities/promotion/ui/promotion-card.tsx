import {
  getLocalizedPromotionType,
  type MarketplacePromotion,
  type PromotionBannerStyle,
} from "../model/promotion";
import { useTranslation } from "~/shared/lib/i18n";
import { Link } from "react-router";

const BANNER_STYLE_ORDER: readonly PromotionBannerStyle[] = [
  "editorial",
  "sale",
  "coupon",
  "frame",
] as const;

const toneClasses: Record<
  MarketplacePromotion["tone"],
  { surface: string; halo: string; chip: string }
> = {
  green: {
    surface: "from-[#194d37] to-[#2f7751]",
    halo: "bg-[#a6d9ae]/30",
    chip: "bg-[#dcefe0] text-[#245b3c]",
  },
  gold: {
    surface: "from-[#8e5709] to-[#c18517]",
    halo: "bg-[#ffe5a7]/35",
    chip: "bg-[#fff0c7] text-[#855206]",
  },
  violet: {
    surface: "from-[#4f3a79] to-[#765ba7]",
    halo: "bg-[#dfd4ff]/35",
    chip: "bg-[#eee9fa] text-[#584281]",
  },
  coral: {
    surface: "from-[#923d2d] to-[#c85d47]",
    halo: "bg-[#ffd0c3]/35",
    chip: "bg-[#fae5df] text-[#97402f]",
  },
};

export interface BannerStyles {
  containerStyle?: React.CSSProperties;
  containerClass: string;
  haloStyle?: React.CSSProperties;
  haloClass: string;
  chipStyle?: React.CSSProperties;
  chipClass: string;
}

export function parseHexColor(
  hex?: string,
): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return isNaN(r) || isNaN(g) || isNaN(b) ? null : { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return isNaN(r) || isNaN(g) || isNaN(b) ? null : { r, g, b };
  }
  return null;
}

/** WCAG 2.1 relative luminance for dynamic foreground contrast over brand colors. */
function isLightRgb(rgb: { r: number; g: number; b: number }): boolean {
  const toLinear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const lum =
    0.2126 * toLinear(rgb.r) +
    0.7152 * toLinear(rgb.g) +
    0.0722 * toLinear(rgb.b);
  return lum > 0.36;
}

function darkenRgb(
  rgb: { r: number; g: number; b: number },
  factor: number,
): { r: number; g: number; b: number } {
  return {
    r: Math.max(8, Math.round(rgb.r * factor)),
    g: Math.max(8, Math.round(rgb.g * factor)),
    b: Math.max(10, Math.round(rgb.b * factor)),
  };
}

function isCustomBrandColor(color?: string): boolean {
  if (!color) return false;
  const normalized = color.trim().toLowerCase();
  return normalized !== "" && normalized !== "#0284c7";
}

export function resolveBannerStyle(
  promotion: Pick<MarketplacePromotion, "id" | "bannerStyle">,
  index?: number,
): PromotionBannerStyle {
  if (
    promotion.bannerStyle === "editorial" ||
    promotion.bannerStyle === "sale" ||
    promotion.bannerStyle === "coupon" ||
    promotion.bannerStyle === "frame"
  ) {
    return promotion.bannerStyle;
  }
  if (typeof index === "number" && index >= 0) {
    return BANNER_STYLE_ORDER[index % BANNER_STYLE_ORDER.length];
  }
  let hash = 0;
  for (let i = 0; i < promotion.id.length; i += 1) {
    hash = (hash * 31 + promotion.id.charCodeAt(i)) >>> 0;
  }
  return BANNER_STYLE_ORDER[hash % BANNER_STYLE_ORDER.length];
}

export function getBannerStyles(
  brandColorFallback?: string,
  toneName?: MarketplacePromotion["tone"],
): BannerStyles {
  const tone = toneClasses[toneName || "green"] || toneClasses.green;
  const rgb = parseHexColor(brandColorFallback);

  if (!rgb) {
    return {
      containerStyle: undefined,
      containerClass: tone.surface,
      haloStyle: undefined,
      haloClass: tone.halo,
      chipStyle: undefined,
      chipClass: tone.chip,
    };
  }

  const { r, g, b } = rgb;
  const darkR = Math.round(r * 0.55);
  const darkG = Math.round(g * 0.55);
  const darkB = Math.round(b * 0.55);
  const lightR = Math.min(255, Math.round(r * 1.25 + 20));
  const lightG = Math.min(255, Math.round(g * 1.25 + 20));
  const lightB = Math.min(255, Math.round(b * 1.25 + 20));

  return {
    containerStyle: {
      backgroundImage: `linear-gradient(135deg, rgb(${darkR}, ${darkG}, ${darkB}) 0%, rgb(${r}, ${g}, ${b}) 55%, rgb(${lightR}, ${lightG}, ${lightB}) 100%)`,
    },
    containerClass: "",
    haloStyle: {
      backgroundColor: `rgba(${lightR}, ${lightG}, ${lightB}, 0.35)`,
    },
    haloClass: "",
    chipStyle: {
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      color: "#ffffff",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      borderColor: "rgba(255, 255, 255, 0.25)",
    },
    chipClass: "border",
  };
}

function formatCampaignEndDate(date?: string | null, locale = "en-US") {
  if (!date || date.startsWith("2099")) return "";
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

/**
 * Concave inner corner SVG fillet for the Framed banner tabs (Figma Frame 1).
 */
function InnerCornerFillet({
  className,
  color,
}: {
  className: string;
  color: string;
}) {
  return (
    <svg
      viewBox="0 0 18 18"
      aria-hidden="true"
      className={`pointer-events-none h-[18px] w-[18px] ${className}`}
      fill="none"
    >
      <path d="M0 0H18C8.05887 0 0 8.05887 0 18V0Z" fill={color} />
    </svg>
  );
}

/**
 * Campaign discovery banner matching Figma `HoReCa / Offer banner · Campaign`
 * (`editorial`, `sale`, `coupon`, `frame`). Shared by live HoReCa offer cards
 * and the supplier editor preview.
 */
export function PromotionBanner({
  promotion,
  interactive = false,
  index,
}: {
  promotion: MarketplacePromotion;
  interactive?: boolean;
  index?: number;
}) {
  const { t, language } = useTranslation();
  const dateLocale =
    language === "ru" ? "ru-RU" : language === "hy" ? "hy-AM" : "en-US";
  const styleVariant = resolveBannerStyle(promotion, index);
  const formattedEndDate = formatCampaignEndDate(promotion?.endDate, dateLocale);
  const promotionTypeLabel = getLocalizedPromotionType(promotion.type, t);
  const validityLabel = formattedEndDate
    ? `${t("promotions.validUntil")} ${formattedEndDate}`
    : t("promotions.noEndDate");

  const customRgb = isCustomBrandColor(promotion.brandColorFallback)
    ? parseHexColor(promotion.brandColorFallback)
    : null;

  const hoverClasses = interactive
    ? "transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_20px_38px_rgba(15,23,42,0.16)]"
    : "";

  const imgHoverClasses = interactive
    ? "transition duration-500 group-hover:scale-[1.04]"
    : "";

  // ---------------------------------------------------------------------------
  // 1. EDITORIAL (`Style=Editorial`)
  // ---------------------------------------------------------------------------
  if (styleVariant === "editorial") {
    const baseRgb = customRgb
      ? darkenRgb(customRgb, 0.44)
      : { r: 88, g: 27, b: 10 };
    const accentRgb = customRgb ?? { r: 162, g: 58, b: 22 };
    const bgSolid = `rgb(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b})`;

    return (
      <div
        style={{ backgroundColor: bgSolid }}
        className={`group relative aspect-[424/300] min-h-[224px] w-full overflow-hidden rounded-[24px] text-white shadow-[0_12px_30px_rgba(15,23,42,0.12)] ${hoverClasses}`}
      >
        {promotion.visualUrl ? (
          <>
            <img
              src={promotion.visualUrl}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover object-right ${imgHoverClasses}`}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(90deg, ${bgSolid} 0%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.94) 38%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.45) 66%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.08) 100%)`,
              }}
            />
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(circle at 82% 45%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.65) 0%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0) 64%), linear-gradient(125deg, rgb(${Math.max(10, baseRgb.r - 18)}, ${Math.max(6, baseRgb.g - 10)}, ${Math.max(6, baseRgb.b - 6)}) 0%, ${bgSolid} 55%, rgb(${Math.min(255, baseRgb.r + 36)}, ${Math.min(255, baseRgb.g + 22)}, ${Math.min(255, baseRgb.b + 14)}) 100%)`,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full border-[22px] border-white/[0.08]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 right-8 h-44 w-44 rounded-full bg-white/[0.06] blur-2xl"
            />
          </>
        )}

        <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
          <div>
            <span className="inline-flex max-w-[72%] items-center rounded-full border border-white/65 bg-black/15 px-3.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/95 backdrop-blur-[2px]">
              <span className="truncate">{promotion.supplierName}</span>
            </span>
          </div>

          <h3 className="synko-banner-serif my-auto max-w-[68%] py-2 text-[26px] font-bold leading-[1.06] tracking-[-0.015em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)] sm:text-[32px] line-clamp-2">
            {promotion.title}
          </h3>

          <div>
            <div className="inline-flex max-w-full flex-col items-center justify-center rounded-full border border-white/70 bg-black/30 px-4 py-1.5 text-center backdrop-blur-xs sm:px-5 sm:py-2">
              <span className="truncate text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-white sm:text-[11px]">
                {promotionTypeLabel}
              </span>
              <span className="mt-0.5 truncate text-[10px] font-medium text-white/90 sm:text-[10.5px]">
                {validityLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. BOLD SALE (`Style=Sale`)
  // ---------------------------------------------------------------------------
  if (styleVariant === "sale") {
    const baseRgb = customRgb
      ? darkenRgb(customRgb, 0.32)
      : { r: 6, g: 20, b: 48 };
    const bloomRgb = customRgb ?? { r: 29, g: 78, b: 216 };
    const bgSolid = `rgb(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b})`;

    return (
      <div
        style={{ backgroundColor: bgSolid }}
        className={`group relative aspect-[424/300] min-h-[224px] w-full overflow-hidden rounded-[24px] text-white shadow-[0_12px_30px_rgba(15,23,42,0.14)] ${hoverClasses}`}
      >
        {promotion.visualUrl ? (
          <>
            <img
              src={promotion.visualUrl}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover object-right ${imgHoverClasses}`}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(90deg, ${bgSolid} 0%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.92) 42%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.34) 70%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0.14) 100%), linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.48) 100%)`,
              }}
            />
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(circle at 78% 36%, rgba(${bloomRgb.r}, ${bloomRgb.g}, ${bloomRgb.b}, 0.65) 0%, rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 0) 64%), linear-gradient(135deg, ${bgSolid} 0%, rgb(${Math.min(255, baseRgb.r + 14)}, ${Math.min(255, baseRgb.g + 26)}, ${Math.min(255, baseRgb.b + 58)}) 100%)`,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 bottom-4 h-44 w-44 rounded-full bg-[#dff24c]/15 blur-3xl"
            />
          </>
        )}

        <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-[11px] font-extrabold uppercase tracking-[0.15em] text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]">
              {promotion.supplierName}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-full bg-[#dff24c] px-3.5 py-1 text-[11px] font-extrabold tracking-[0.01em] text-[#17202a] shadow-xs">
              {promotionTypeLabel}
            </span>
          </div>

          <div className="mt-auto pt-4">
            <h3 className="synko-banner-condensed max-w-[74%] text-[30px] font-bold uppercase leading-[0.96] tracking-[0.01em] text-[#dff24c] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] sm:text-[36px] line-clamp-2">
              {promotion.title}
            </h3>
            <p className="mt-2.5 flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.11em] text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] sm:text-[11px]">
              <span
                aria-hidden="true"
                className="h-[2px] w-4 shrink-0 rounded-full bg-[#dff24c]"
              />
              <span className="truncate">{validityLabel}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 3. COUPON TICKET (`Style=Coupon`)
  // ---------------------------------------------------------------------------
  if (styleVariant === "coupon") {
    const stubHex = customRgb ? promotion.brandColorFallback! : "#e95050";
    const stubRgb = customRgb ?? { r: 233, g: 80, b: 80 };
    const stubLight = isLightRgb(stubRgb);
    const stubTextClass = stubLight ? "text-[#181b22]" : "text-white";
    const stubSubTextClass = stubLight ? "text-[#181b22]/80" : "text-white/90";
    const watermarkWord =
      (promotion.title.trim().split(/\s+/)[0] || promotion.supplierName || "OFFER").toUpperCase();

    return (
      <div
        className={`group relative flex aspect-[424/300] min-h-[224px] w-full flex-col overflow-hidden rounded-[24px] bg-[#142e1f] text-white shadow-[0_12px_30px_rgba(15,23,42,0.12)] ${hoverClasses}`}
      >
        {/* Upper ticket body */}
        <div className="relative flex flex-1 overflow-hidden bg-[#142e1f]">
          {/* Subtle stacked condensed watermark */}
          <div
            aria-hidden="true"
            className="synko-banner-condensed pointer-events-none absolute -top-2 left-3 select-none text-[54px] font-bold uppercase leading-[0.84] tracking-[-0.02em] text-white/[0.09] sm:text-[64px]"
          >
            <div className="truncate max-w-[260px]">{watermarkWord}</div>
            <div className="truncate max-w-[260px]">{watermarkWord}</div>
          </div>

          {promotion.visualUrl ? (
            <>
              <img
                src={promotion.visualUrl}
                alt=""
                className={`absolute inset-0 h-full w-full object-cover object-right ${imgHoverClasses}`}
              />
              <span
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #142e1f 0%, rgba(20,46,31,0.92) 44%, rgba(20,46,31,0.34) 68%, rgba(20,46,31,0.06) 100%)",
                }}
              />
            </>
          ) : (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#2f7d4f]/35 blur-2xl"
            />
          )}

          <div className="relative z-10 flex h-full max-w-[68%] flex-col justify-end p-5 pb-3.5 sm:px-6">
            <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/85">
              {promotion.supplierName}
            </p>
            <h3 className="mt-1 text-[22px] font-extrabold leading-[1.06] tracking-[-0.025em] text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.3)] sm:text-[26px] line-clamp-2">
              {promotion.title}
            </h3>
          </div>
        </div>

        {/* Perforated tear line + bottom stub */}
        <div
          style={{
            backgroundColor: stubHex,
            ["--synko-surface-bg" as string]: stubHex,
          }}
          className={`relative flex min-h-[72px] shrink-0 items-center justify-between gap-3 border-t-2 border-dashed border-white/85 px-5 py-3 sm:min-h-[82px] sm:px-6 ${stubTextClass}`}
        >
          {/* Left & right circular ticket cutouts */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-2.5 top-0 h-5 w-5 -translate-y-1/2 rounded-full bg-[var(--synko-surface)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-2.5 top-0 h-5 w-5 -translate-y-1/2 rounded-full bg-[var(--synko-surface)]"
          />

          <span
            style={{ backgroundColor: "#ffffff", color: "#181b22" }}
            className="inline-flex max-w-[52%] shrink-0 items-center rounded-[10px] px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] shadow-2xs sm:px-3.5 sm:text-[11px]"
          >
            <span className="truncate">{promotionTypeLabel}</span>
          </span>

          <div className="flex min-w-0 items-baseline justify-end gap-1.5 text-right">
            {formattedEndDate ? (
              <>
                <span className={`shrink-0 text-[10.5px] font-semibold ${stubSubTextClass}`}>
                  {t("promotions.untilShort")}
                </span>
                <span className="synko-banner-condensed truncate text-[20px] font-bold uppercase leading-none tracking-[0.01em] sm:text-[24px]">
                  {formattedEndDate}
                </span>
              </>
            ) : (
              <span className="synko-banner-condensed truncate text-[16px] font-bold uppercase leading-none tracking-[0.02em] sm:text-[18px]">
                {t("promotions.noEndDate")}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 4. FRAMED (`Frame 1`)
  // ---------------------------------------------------------------------------
  const frameHex = customRgb ? promotion.brandColorFallback! : "#e85d86";
  const frameRgb = customRgb ?? { r: 232, g: 93, b: 134 };
  const frameIsLight = isLightRgb(frameRgb);
  const frameTabTextColor = frameIsLight ? "#181b22" : "#ffffff";
  const pillAccentTextColor = frameIsLight ? "#181b22" : frameHex;

  return (
    <div
      style={{ backgroundColor: frameHex }}
      className={`group relative aspect-[424/300] min-h-[224px] w-full overflow-hidden rounded-[24px] p-[12px] shadow-[0_12px_30px_rgba(15,23,42,0.12)] sm:p-[13px] ${hoverClasses}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[20px] bg-[#161c2c] text-white">
        {promotion.visualUrl ? (
          <>
            <img
              src={promotion.visualUrl}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover ${imgHoverClasses}`}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-black/25"
            />
          </>
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 75% 28%, rgba(${frameRgb.r}, ${frameRgb.g}, ${frameRgb.b}, 0.55) 0%, rgba(22, 28, 44, 0) 62%), linear-gradient(145deg, #161c2c 0%, #242b42 100%)`,
            }}
          />
        )}

        {/* Top-left carved corner tab seamlessly joined to frame border */}
        <div
          style={{ backgroundColor: frameHex }}
          className="absolute left-0 top-0 z-10 rounded-br-[20px] pb-2.5 pr-3 pl-0.5 pt-0.5"
        >
          <span
            style={{ backgroundColor: "#ffffff", color: pillAccentTextColor }}
            className="inline-flex max-w-[180px] items-center rounded-full px-3.5 py-1 text-[11px] font-bold shadow-2xs"
          >
            <span className="truncate">{promotionTypeLabel}</span>
          </span>
          <InnerCornerFillet
            color={frameHex}
            className="absolute -right-[17px] top-0"
          />
          <InnerCornerFillet
            color={frameHex}
            className="absolute -bottom-[17px] left-0"
          />
        </div>

        {/* Top-right supplier label */}
        <p className="absolute right-3.5 top-3 z-10 max-w-[44%] truncate text-right text-[10px] font-bold uppercase tracking-[0.14em] text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] sm:right-4 sm:top-3.5 sm:text-[10.5px]">
          {promotion.supplierName}
        </p>

        {/* Center-left bold sans title */}
        <div className="relative z-10 flex h-full flex-col justify-center px-4 pb-8 pt-10 sm:px-5">
          <h3 className="max-w-[82%] text-[24px] font-extrabold leading-[1.03] tracking-[-0.03em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.48)] sm:text-[30px] line-clamp-2">
            {promotion.title}
          </h3>
        </div>

        {/* Bottom validity prefix label + carved bottom-right date tab */}
        <div className="pointer-events-none absolute bottom-0 right-0 z-10 flex items-end">
          {formattedEndDate ? (
            <span className="mb-2 mr-2.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] sm:text-[10.5px]">
              <span
                aria-hidden="true"
                className="h-[1.5px] w-3 rounded-full bg-white/85"
              />
              <span>{t("promotions.validUntil")}</span>
            </span>
          ) : null}

          <div
            style={{ backgroundColor: frameHex, color: frameTabTextColor }}
            className="relative rounded-tl-[20px] pb-1.5 pl-4 pr-3 pt-2 text-[11px] font-bold uppercase tracking-[0.06em] sm:text-[12px]"
          >
            <span>{formattedEndDate || t("promotions.noEndDate")}</span>
            <InnerCornerFillet
              color={frameHex}
              className="absolute -left-[17px] bottom-0 rotate-180"
            />
            <InnerCornerFillet
              color={frameHex}
              className="absolute -top-[17px] right-0 rotate-180"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A discovery banner: campaign-styled card linking to the full offer detail page. */
export function PromotionCard({
  promotion,
  index,
}: {
  promotion: MarketplacePromotion;
  index?: number;
}) {
  return (
    <Link
      to={`/horeca/promotions/${promotion.id}`}
      className="block rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <PromotionBanner promotion={promotion} interactive index={index} />
    </Link>
  );
}
