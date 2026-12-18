import { useState, type ReactNode } from "react";
import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { X } from "lucide-react";
import { useTranslation } from "~/shared/lib/i18n";

export type ModalProps = {
  title: string;
  description?: string;
  isOpen: boolean;
  onClose?: () => void;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  children: ReactNode;
};

const sizeClasses: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "sm:max-w-md",
  md: "sm:max-w-2xl",
  lg: "sm:max-w-4xl",
  xl: "sm:max-w-6xl",
  "2xl": "sm:max-w-7xl",
};

export default function Modal({
  title,
  description,
  isOpen,
  onClose = () => {},
  size = "md",
  children,
}: ModalProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-[#212633]/35 backdrop-blur-[4px] transition duration-200 data-closed:opacity-0"
      />

      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-6">
          <DialogPanel
            transition
            className={`relative flex w-full flex-col overflow-hidden border border-[#e6e8ee] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.22)] transition duration-200 data-closed:translate-y-6 data-closed:opacity-0 sm:max-h-[min(92vh,56rem)] sm:rounded-[24px] sm:data-closed:translate-y-0 sm:data-closed:scale-95 dark:border-slate-800 dark:bg-[#131b2a] ${sizeClasses[size]} rounded-t-[24px]`}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-5 top-5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e6e8ee] bg-white text-[#5e6270] transition hover:border-[#d5d9e2] hover:bg-[#f7f8fa] hover:text-[#22252e] focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label={t("common.close")}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="border-b border-[#e6e8ee] bg-[#f7f8fa] px-6 pb-5 pt-6 sm:px-7 sm:pb-5 sm:pt-6 dark:border-slate-800 dark:bg-slate-900/60">
              <DialogTitle className="pr-12 text-xl font-semibold tracking-[-0.015em] text-[#22252e] sm:text-2xl dark:text-white">
                {title}
              </DialogTitle>

              {description ? (
                <Description className="mt-1.5 max-w-2xl pr-12 text-sm leading-6 text-[#5e6270] dark:text-slate-400">
                  {description}
                </Description>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-7 sm:py-6">
              {children}
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}

export const useModalState = () => {
  const [isOpen, setIsOpen] = useState(false);

  const openModal = () => setIsOpen(true);
  const closeModal = () => setIsOpen(false);

  return {
    isOpen,
    openModal,
    closeModal,
  };
};
