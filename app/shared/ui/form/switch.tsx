import { Switch as HeadlessSwitch } from "@headlessui/react";

export type SwitchFieldProps = {
  title: string;
  description?: string;
  checked: boolean;
  onSave: (checked: boolean) => void;
  isSubmitting?: boolean;
  size?: "sm" | "md" | "lg";
  statusLabel?: string;
};

const trackSizeClasses: Record<
  NonNullable<SwitchFieldProps["size"]>,
  string
> = {
  sm: "h-5 w-9",
  md: "h-6 w-11",
  lg: "h-7 w-14",
};

const thumbSizeClasses: Record<
  NonNullable<SwitchFieldProps["size"]>,
  string
> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

const thumbTranslateClasses: Record<
  NonNullable<SwitchFieldProps["size"]>,
  string
> = {
  sm: "group-data-[checked]:translate-x-4",
  md: "group-data-[checked]:translate-x-5",
  lg: "group-data-[checked]:translate-x-7",
};

export default function SwitchField({
  title,
  description,
  checked,
  onSave,
  isSubmitting = false,
  size = "md",
  statusLabel,
}: SwitchFieldProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#22252e] dark:text-white">{title}</p>
        {description ? (
          <p className="mt-1 text-sm text-[#5e6270] dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {statusLabel ? (
          <span
            className={`text-xs font-semibold ${
              checked ? "text-[#15803d] dark:text-emerald-400" : "text-[#8a8f9e] dark:text-slate-400"
            }`}
          >
            {statusLabel}
          </span>
        ) : null}
        <HeadlessSwitch
          checked={checked}
          onChange={onSave}
          disabled={isSubmitting}
          className={`group relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#15803d]/20 disabled:cursor-not-allowed disabled:opacity-60 ${trackSizeClasses[size]} ${checked ? "bg-[#15803d]" : "bg-[#d5d9e2] dark:bg-slate-700"}`}
        >
          <span
            className={`inline-block transform rounded-full bg-[#ffffff] shadow transition-transform duration-200 ${thumbSizeClasses[size]} ${thumbTranslateClasses[size]} translate-x-0.5`}
          />
        </HeadlessSwitch>
      </div>
    </div>
  );
}
