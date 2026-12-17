import type { ReactNode } from "react";

type DashboardPageHeaderProps = {
  children: ReactNode;
  className?: string;
};

export default function DashboardPageHeader({
  children,
  className = "",
}: DashboardPageHeaderProps) {
  return (
    <div
      className={`relative sm:sticky sm:top-0 z-10 bg-[#f7f7fa]/95 dark:bg-[#0b0f17]/95 py-2.5 backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}
