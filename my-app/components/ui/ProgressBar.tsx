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
          {label && <span className="text-sm font-medium text-gray-700">{label}</span>}
          {showPercentage && (
            <span className="text-sm font-semibold text-gray-900">
              {clampedValue.toFixed(0)}%
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          "w-full bg-gray-200 rounded-full overflow-hidden",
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
              "bg-gradient-to-r from-blue-500 to-blue-600": color === "blue",
              "bg-gradient-to-r from-green-500 to-green-600": color === "green",
              "bg-gradient-to-r from-purple-500 to-purple-600": color === "purple",
              "bg-gradient-to-r from-red-500 to-red-600": color === "red",
            }
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
}
