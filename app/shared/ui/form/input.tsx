import React from "react";
import { Input as HeadlessInput } from "@headlessui/react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "~/shared/lib/i18n";
import FieldError from "./field-error";

export type InputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size"
> & {
  variant?: "default" | "ghost";
  size?: "sm" | "md" | "lg";
  error?: boolean;
  errorMessage?: string;
  label?: React.ReactNode;
  labelClassName?: string;
  containerClassName?: string;
  className?: string;
};

const sizeClasses: Record<NonNullable<InputProps["size"]>, string> = {
  sm: "min-h-10 px-3.5 py-2 text-sm",
  md: "min-h-12 px-4 py-2.5 text-[15px]",
  lg: "min-h-14 px-4 py-3 text-base",
};

const variantClasses: Record<NonNullable<InputProps["variant"]>, string> = {
  default:
    "border-[#e6e8ee] bg-white text-[#22252e] hover:border-[#c9cdd6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600",
  ghost: "bg-transparent border-transparent dark:text-slate-100",
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      variant = "default",
      size = "md",
      error = false,
      errorMessage,
      label,
      labelClassName = "",
      containerClassName = "",
      className = "",
      id,
      type,
      ...props
    },
    ref,
  ) => {
    const { t } = useTranslation();
    const isAriaInvalid =
      props["aria-invalid"] === true || props["aria-invalid"] === "true";
    const isInvalid = error || Boolean(errorMessage) || isAriaInvalid;
    const isPassword = type === "password";
    const [isPasswordVisible, setIsPasswordVisible] = React.useState(false);

    const stateClasses = isInvalid
      ? "border-red-400 bg-red-50/40 text-red-950 placeholder:text-red-300 focus-visible:border-red-500 focus-visible:ring-red-200 dark:border-red-500 dark:bg-red-950/30 dark:text-red-100 dark:placeholder:text-red-300/70"
      : "focus-visible:border-primary focus-visible:ring-primary/20 dark:focus-visible:ring-primary/30";

    return (
      <div className={containerClassName}>
        {label ? (
          <label
            htmlFor={id}
            className={`mb-2 block text-sm font-medium text-slate-900 dark:text-slate-200 ${labelClassName}`.trim()}
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <HeadlessInput
            id={id}
            ref={ref as React.Ref<HTMLInputElement>}
            type={isPassword && isPasswordVisible ? "text" : type}
            aria-invalid={
              isInvalid ? "true" : (props["aria-invalid"] ?? "false")
            }
            className={`block w-full rounded-xl border placeholder:text-slate-400 transition-[border-color,box-shadow,background-color,color] duration-200 focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:border-slate-800 dark:disabled:bg-slate-900/70 dark:disabled:text-slate-500 ${sizeClasses[size]} ${variantClasses[variant]} ${stateClasses} ${isPassword ? "pr-11" : ""} ${className}`}
            {...props}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setIsPasswordVisible((current) => !current)}
              className="synko-input-icon-btn absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition hover:text-slate-800"
              aria-label={isPasswordVisible ? t("common.hidePassword") : t("common.showPassword")}
              aria-pressed={isPasswordVisible}
            >
              {isPasswordVisible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
        <FieldError message={errorMessage} />
      </div>
    );
  },
);

Input.displayName = "Input";

export default Input;
