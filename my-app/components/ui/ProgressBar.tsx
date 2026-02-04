// Componente de Progress Bar
"use client";

import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
  showPercentage?: boolean;
  size?: "sm" | "md" | "lg";
  color?: "blue" | "green" | "purple" | "red";
  className?: string;
}

export default function ProgressBar({
  value,
  label,
  showPercentage = true,
  size = "md",
  color = "blue",
  className,
}: ProgressBarProps) {
  const clampedValue = Math.min(Math.max(value, 0), 100);

  return (
    <div className={cn("w-full", className)}>
      {(label || showPercentage) && (
        <div className="flex justify-between items-center mb-2">
          {label && <span className="text-sm font-medium text-[color-mix(in oklab,var(--foreground)80%,transparent)]">{label}</span>}
          {showPercentage && (
            <span className="text-sm font-semibold text-[var(--foreground)]">
              {clampedValue.toFixed(0)}%
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          "w-full bg-[var(--muted)] rounded-full overflow-hidden",
          {
            "h-1": size === "sm",
            "h-2": size === "md",
            "h-3": size === "lg",
          }
        )}
      >
        <div
          className={cn(
            "h-full transition-all duration-300 ease-out rounded-full",
            {
              "bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)]": color === "blue",
              "bg-gradient-to-r from-[var(--success)] to-[color-mix(in oklab,var(--success)80%,black)]": color === "green",
              "bg-gradient-to-r from-[var(--secondary)] to-[color-mix(in oklab,var(--secondary)80%,black)]": color === "purple",
              "bg-gradient-to-r from-[var(--error)] to-[color-mix(in oklab,var(--error)80%,black)]": color === "red",
            }
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
}
