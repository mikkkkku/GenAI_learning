import React from "react";

export type DotVariant = "pass" | "active" | "idle" | "muted";

interface StatusDotProps {
  variant: DotVariant;
  label: string;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({
  variant,
  label,
  className = "",
}) => {
  const dotClasses =
    variant === "pass"
      ? "bg-[#2E5B46]"
      : variant === "active"
        ? "bg-[#C96442]"
        : variant === "muted"
          ? "bg-[#9A958C]"
          : "border-[1.5px] border-[#B8B4AB] bg-transparent";

  const textClasses =
    variant === "pass"
      ? "text-[#1F1E1C]"
      : variant === "active"
        ? "text-[#1F1E1C]"
        : "text-[#6B6860]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium leading-none whitespace-nowrap ${textClasses} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block size-[6px] shrink-0 rounded-full ${dotClasses}`}
      />
      <span>{label}</span>
    </span>
  );
};
