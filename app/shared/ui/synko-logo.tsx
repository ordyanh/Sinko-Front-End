import type { SVGProps } from "react";

export type SynkoLogoAccent = "blue" | "horeca" | "mono";

type SynkoMarkProps = SVGProps<SVGSVGElement> & {
  accent?: SynkoLogoAccent;
  inverted?: boolean;
};

/**
 * Exact SYNKO sync mark from Figma (node 229:13 / 288:304).
 * Two tangent sync arrows with 180-degree rotational symmetry.
 */
export function SynkoMark({
  accent = "blue",
  inverted = false,
  className = "h-[30px] w-[18px]",
  ...props
}: SynkoMarkProps) {
  const inkColor = inverted ? "#ffffff" : "var(--synko-ink, #22252e)";
  const accentColor =
    accent === "mono"
      ? inkColor
      : accent === "horeca"
        ? inverted
          ? "#ee7fa0"
          : "#e85d86"
        : inverted
          ? "#a9c7ff"
          : "#2563eb";

  return (
    <svg
      viewBox="0 0 18 31"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M14.1402 5.25958C13.6703 4.44569 13.0296 3.74335 12.2622 3.20094C11.4947 2.65853 10.6188 2.28896 9.69481 2.11768C8.77078 1.9464 7.8206 1.97749 6.90975 2.2088C5.99889 2.44012 5.14901 2.86616 4.41867 3.45757C3.68834 4.04898 3.0949 4.79171 2.67926 5.63456C2.26361 6.47742 2.03564 7.40037 2.01106 8.33981C1.98648 9.27926 2.16586 10.2129 2.53685 11.0763C2.90784 11.9397 3.46162 12.7125 4.16002 13.3413"
        stroke={inkColor}
        strokeWidth="4.01766"
        strokeLinecap="round"
      />
      <path
        d="M6.91017 15.8613L1.0208 15.9138L6.45033 9.98975L6.91017 15.8613Z"
        fill={inkColor}
        stroke={inkColor}
        strokeWidth="1.14797"
        strokeLinejoin="round"
      />
      <path
        d="M2.87987 24.7624C3.34972 25.5763 3.99043 26.2786 4.75787 26.821C5.52531 27.3634 6.40121 27.733 7.32524 27.9043C8.24927 28.0756 9.19945 28.0445 10.1103 27.8132C11.0212 27.5818 11.871 27.1558 12.6014 26.5644C13.3317 25.973 13.9251 25.2303 14.3408 24.3874C14.7564 23.5445 14.9844 22.6216 15.009 21.6821C15.0336 20.7427 14.8542 19.8091 14.4832 18.9457C14.1122 18.0822 13.5584 17.3095 12.86 16.6807"
        stroke={accentColor}
        strokeWidth="4.01766"
        strokeLinecap="round"
      />
      <path
        d="M10.1099 14.1607L15.9992 14.1082L10.5697 20.0322L10.1099 14.1607Z"
        fill={accentColor}
        stroke={accentColor}
        strokeWidth="1.14797"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type SynkoLogoProps = {
  accent?: SynkoLogoAccent;
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = {
  sm: { mark: "h-[28px] w-[16px]", text: "text-[19px]" },
  md: { mark: "h-[34px] w-[20px]", text: "text-[22px]" },
  lg: { mark: "h-[36px] w-[21px]", text: "text-[24px]" },
};

/**
 * Horizontal SYNKO brand lockup matching Figma node 229:17 / 254:2.
 */
export function SynkoLogo({
  accent = "blue",
  inverted = false,
  size = "md",
  className = "",
}: SynkoLogoProps) {
  const s = sizeMap[size];
  return (
    <span
      className={`inline-flex items-center gap-3 select-none ${className}`}
      aria-label="SYNKO"
    >
      <SynkoMark accent={accent} inverted={inverted} className={s.mark} />
      <span
        className={`font-extrabold leading-none tracking-[-0.02em] ${s.text} ${
          inverted ? "text-white" : "text-[#22252e] dark:text-slate-100"
        }`}
      >
        SYNKO
      </span>
    </span>
  );
}

export default SynkoLogo;
