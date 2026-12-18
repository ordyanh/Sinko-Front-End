import { useEffect, useRef, useState } from "react";
import { Check, Laptop, Moon, Sun } from "lucide-react";
import { useTheme, type Theme } from "~/shared/lib/theme";
import { useTranslation } from "~/shared/lib/i18n";

type ThemeToggleProps = {
  variant?: "button" | "dropdown";
  size?: "sm" | "md";
  surface?: "white" | "muted";
  className?: string;
};

export default function ThemeToggle({
  variant = "button",
  size = "md",
  surface = "white",
  className = "",
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  const isDark = resolvedTheme === "dark";

  if (variant === "button") {
    const dim = size === "sm" ? "h-10 w-10" : "h-12 w-12";
    const iconDim = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
    const surfaceStyle =
      surface === "muted"
        ? "border-transparent bg-[#f2f3f6] text-[#22252e] hover:bg-[#e6e8ee] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        : "border-[#e6e8ee] bg-white text-[#22252e] shadow-[0_6px_18px_rgba(15,23,42,0.04)] hover:border-primary/35 hover:text-primary dark:border-slate-800 dark:bg-[#131b2a] dark:text-slate-200 dark:hover:border-slate-700 dark:hover:text-amber-400";

    return (
      <button
        id="theme-toggle-button"
        type="button"
        onClick={toggleTheme}
        className={`group relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${dim} ${surfaceStyle} ${className}`}
        aria-label={t("common.toggleTheme", "Toggle theme")}
        title={
          isDark
            ? `${t("common.themeDark")} → ${t("common.themeLight")}`
            : `${t("common.themeLight")} → ${t("common.themeDark")}`
        }
      >
        <Sun
          className={`${iconDim} transition-transform duration-300 ${
            isDark
              ? "rotate-0 scale-100 text-amber-400"
              : "absolute -rotate-90 scale-0 opacity-0"
          }`}
          aria-hidden="true"
        />
        <Moon
          className={`${iconDim} transition-transform duration-300 ${
            isDark
              ? "absolute rotate-90 scale-0 opacity-0"
              : "rotate-0 scale-100 text-[#22252e] group-hover:text-primary"
          }`}
          aria-hidden="true"
        />
      </button>
    );
  }

  const options: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
    { value: "light", label: t("common.themeLight", "Light"), icon: Sun },
    { value: "dark", label: t("common.themeDark", "Dark"), icon: Moon },
    { value: "system", label: t("common.themeSystem", "System"), icon: Laptop },
  ];

  const CurrentIcon = theme === "system" ? Laptop : isDark ? Moon : Sun;

  return (
    <div ref={dropdownRef} className={`relative inline-block text-left ${className}`}>
      <button
        id="theme-dropdown-button"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-4 py-2 text-center text-xs font-semibold text-[#22252e] shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition hover:bg-[#f7f8fa] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/20 dark:border-slate-800 dark:bg-[#131b2a] dark:text-slate-200 dark:hover:bg-slate-800"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t("common.theme", "Theme")}
      >
        <CurrentIcon className="h-4 w-4 shrink-0 text-[#5e6270] dark:text-slate-400" aria-hidden="true" />
        <span className="capitalize">
          {theme === "system"
            ? t("common.themeSystem", "System")
            : isDark
              ? t("common.themeDark", "Dark")
              : t("common.themeLight", "Light")}
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t("common.theme", "Theme")}
          className="absolute right-0 z-50 mt-2 min-w-40 overflow-hidden rounded-2xl border border-[#e6e8ee] bg-white p-1.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-[#131b2a]"
        >
          {options.map((option) => {
            const isSelected = theme === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setTheme(option.value);
                  setIsOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  isSelected
                    ? "bg-primary/10 font-semibold text-primary dark:bg-primary/20"
                    : "text-[#3f4451] hover:bg-[#f7f8fa] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </span>
                {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
