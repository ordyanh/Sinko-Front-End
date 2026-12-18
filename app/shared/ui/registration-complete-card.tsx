import { MailCheck, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import Button from "~/shared/ui/button";
import { translateValidationMessage, useTranslation } from "~/shared/lib/i18n";

type RegistrationCompleteCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  notice?: string;
  registeredEmail?: string;
  verificationCode?: string;
  onVerificationCodeChange?: (code: string) => void;
  onConfirm?: (event: FormEvent<HTMLFormElement>) => void;
  onResend?: () => void;
  isSubmitting?: boolean;
  isResending?: boolean;
  error?: string | null;
  successMessage?: string | null;
};

export default function RegistrationCompleteCard({
  eyebrow,
  title,
  description,
  notice,
  registeredEmail,
  verificationCode: controlledCode,
  onVerificationCodeChange,
  onConfirm,
  onResend,
  isSubmitting = false,
  isResending = false,
  error,
  successMessage,
}: RegistrationCompleteCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [localCode, setLocalCode] = useState("");
  const [cooldown, setCooldown] = useState(45);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const code = controlledCode ?? localCode;
  const setCode = (next: string) => {
    const cleaned = next.replace(/\D/g, "").slice(0, 6);
    setLocalCode(cleaned);
    onVerificationCodeChange?.(cleaned);
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const digits = Array.from({ length: 6 }, (_, index) => code[index] ?? "");

  function handleDigitChange(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const nextDigits = [...digits];
    nextDigits[index] = digit;
    setCode(nextDigits.join(""));

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    setCode(pasted);
    const focusIndex = Math.min(pasted.length, 5);
    inputRefs.current[focusIndex]?.focus();
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (onConfirm) {
      onConfirm(event);
      return;
    }
    event.preventDefault();
    navigate("/login");
  }

  function handleResendClick() {
    setCooldown(45);
    onResend?.();
  }

  return (
    <div className="rounded-[36px] border border-[#e6e8ee] bg-white p-7 shadow-[0_16px_44px_rgba(15,23,42,0.08)] sm:p-11 dark:border-slate-800 dark:bg-[#131b2a]">
      <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
        <div
          className="inline-flex h-[76px] w-[76px] items-center justify-center rounded-full border-4"
          style={{
            backgroundColor: "var(--color-primary-tint)",
            borderColor: "var(--color-primary-border)",
            color: "var(--color-primary)",
          }}
        >
          <MailCheck className="h-8 w-8" aria-hidden="true" />
        </div>
        <div className="mt-5 w-full min-w-0 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {eyebrow}
            </p>
            <h1 className="mt-2 text-[28px] font-semibold leading-9 tracking-[-0.015em] text-[#22252e] dark:text-white">
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-6 text-[#5e6270] dark:text-slate-400">
              {description}
            </p>
            {registeredEmail ? (
              <p className="mt-2 inline-flex items-center rounded-full bg-[#f7f8fa] px-3.5 py-1.5 text-sm font-semibold text-[#22252e] dark:bg-slate-800 dark:text-white">
                {registeredEmail}
              </p>
            ) : null}
          </div>

          {notice ? (
            <div className="rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] px-4 py-3 text-sm text-[#15803d]">
              {notice}
            </div>
          ) : null}

          {error ? (
            <div role="alert" className="rounded-2xl border border-[#fecaca] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]">
              {translateValidationMessage(error, t)}
            </div>
          ) : null}

          {successMessage ? (
            <div className="rounded-2xl border border-[#bbf7d0] bg-[#ecfdf3] px-4 py-3 text-sm text-[#15803d]">
              {translateValidationMessage(successMessage, t)}
            </div>
          ) : null}

          <form onSubmit={handleFormSubmit} className="space-y-5 pt-2">
            <div>
              <label
                htmlFor="otp-digit-0"
                className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#5e6270]"
              >
                {t("auth.verificationCode")}
              </label>
              <div className="flex flex-wrap justify-center gap-2.5 sm:justify-start sm:gap-3">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-digit-${index}`}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    aria-label={`${t("auth.verificationCode")} ${index + 1}`}
                    placeholder="•"
                    className="h-14 w-12 rounded-[12px] border border-[#e6e8ee] bg-white text-center text-lg font-bold text-[#22252e] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 sm:w-14"
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="submit"
                size="lg"
                loading={isSubmitting}
                disabled={code.length < 4 && Boolean(onConfirm)}
                className="sm:flex-1"
              >
                {t("auth.verifyButton")}
              </Button>

              <button
                type="button"
                disabled={cooldown > 0 || isResending}
                onClick={handleResendClick}
                className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-5 text-sm font-semibold text-[#3f4451] transition hover:bg-[#f7f8fa] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>
                  {t("auth.resendCode")}
                  {cooldown > 0 ? ` (00:${String(cooldown).padStart(2, "0")})` : ""}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
