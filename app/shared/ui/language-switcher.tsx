import { useState, useRef, useEffect } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useTranslation, type Language } from "~/shared/lib/i18n";

type LanguageOption = {
  code: Language;
  shortCode: string;
  labelKey: string;
  nativeLabel: string;
  flag: string;
};

const languages: LanguageOption[] = [
  { code: "hy", shortCode: "HY", labelKey: "settings.langArmenian", nativeLabel: "Հայերեն", flag: "🇦🇲" },
  { code: "ru", shortCode: "RU", labelKey: "settings.langRussian", nativeLabel: "Русский", flag: "🇷🇺" },
  { code: "en", shortCode: "EN", labelKey: "settings.langEnglish", nativeLabel: "English", flag: "🇬🇧" },
];

type LanguageSwitcherProps = {
  variant?: "dropdown" | "compact" | "pills";
  surface?: "white" | "muted";
  className?: string;
};

export default function LanguageSwitcher({
  variant = "dropdown",
  surface = "white",
  className = "",
}: LanguageSwitcherProps) {
  const { t, language, setLanguage } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentOption =
    languages.find((lang) => lang.code === language) ?? languages[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (variant === "pills") {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1 rounded-full border border-[#e6e8ee] bg-[#f7f8fa] p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800/80 ${className}`}
        role="group"
        aria-label={t("settings.language")}
      >
        {languages.map((item) => {
          const isSelected = item.code === language;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLanguage(item.code)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 transition ${
                isSelected
                  ? "bg-primary text-primary-content shadow-xs font-semibold"
                  : "text-[#5e6270] hover:bg-white hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              }`}
              aria-pressed={isSelected}
            >
              <span>{item.shortCode}</span>
              <span>·</span>
              <span>{item.nativeLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const isCompact = variant === "compact";
  const surfaceClass =
    surface === "muted"
      ? "border-transparent bg-[#f2f3f6] text-[#22252e] hover:bg-[#e6e8ee] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      : "border-[#e6e8ee] bg-white text-[#22252e] shadow-[0_6px_18px_rgba(15,23,42,0.04)] hover:border-primary/35 dark:border-slate-800 dark:bg-[#131b2a] dark:text-slate-200 dark:hover:border-slate-700";

  return (
    <div ref={dropdownRef} className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex cursor-pointer items-center rounded-full border transition focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/25 ${
          isCompact
            ? "min-h-12 gap-1.5 py-2 pl-4 pr-3.5 text-sm font-semibold"
            : "min-h-10 gap-2 px-3.5 py-2 text-[13px] font-medium"
        } ${surfaceClass}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {!isCompact ? (
          <Globe className="h-[15px] w-[15px] text-[#5e6270] dark:text-slate-400" aria-hidden="true" />
        ) : null}
        <span className="whitespace-nowrap">
          {isCompact
            ? currentOption.shortCode
            : `${currentOption.shortCode} · ${currentOption.nativeLabel}`}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#5e6270] transition-transform dark:text-slate-400 ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t("settings.language")}
          className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-[#e6e8ee] bg-white p-1.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)] focus:outline-hidden dark:border-slate-800 dark:bg-[#131b2a]"
        >
          {languages.map((item) => {
            const isSelected = item.code === language;
            const localizedLabel = t(item.labelKey);
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLanguage(item.code);
                  setIsOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                  isSelected
                    ? "bg-primary/10 font-semibold text-primary dark:bg-primary/20"
                    : "text-[#3f4451] hover:bg-[#f7f8fa] hover:text-[#22252e] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#f2f3f6] text-[10px] font-bold text-[#22252e] dark:bg-slate-800 dark:text-slate-200">
                    {item.shortCode}
                  </span>
                  <div>
                    <p className="leading-tight">{item.nativeLabel}</p>
                    {localizedLabel !== item.nativeLabel ? (
                      <p className="text-[10px] text-[#5e6270] dark:text-slate-400">
                        {localizedLabel}
                      </p>
                    ) : null}
                  </div>
                </div>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
