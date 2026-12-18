import React from "react";
import { Button as HeadlessButton } from "@headlessui/react";
import { LoaderCircle } from "lucide-react";
import { useTranslation } from "~/shared/lib/i18n";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "navy" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  loading?: boolean;
};

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  navy: "btn-navy",
  danger: "btn-danger",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-9 px-3.5 py-2 text-xs leading-4 font-semibold rounded-full",
  md: "min-h-11 px-5 py-2.5 text-[13px] leading-[18px] font-semibold rounded-full",
  lg: "min-h-12 px-[22px] py-3 text-sm leading-5 font-semibold rounded-full",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      className = "",
      children,
      loading = false,
      disabled,
      ...props
    },
    ref,
  ) => {
    const { t } = useTranslation();
    const isDisabled = disabled || loading;

    return (
      <HeadlessButton
        ref={ref as React.Ref<HTMLButtonElement>}
        disabled={isDisabled}
        aria-busy={loading}
        className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variantClasses[variant]} ${sizeClasses[size]} ${className} ${isDisabled ? "cursor-not-allowed opacity-60" : ""}`}
        {...props}
      >
        {loading ? (
          <>
            <LoaderCircle
              className="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
            <span>{children ?? t("common.loading")}</span>
          </>
        ) : (
          children
        )}
      </HeadlessButton>
    );
  },
);

Button.displayName = "Button";

export default Button;
