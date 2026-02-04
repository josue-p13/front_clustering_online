// Componente de Badge
import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "info";
  size?: "sm" | "md" | "lg";
}

const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    { className, variant = "default", size = "md", children, ...props },
    ref,
  ) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-medium rounded-full",
          {
            // Variantes
            "bg-gray-100 text-gray-900": variant === "default",
            "bg-green-100 text-green-800 border border-green-200":
              variant === "success",
            "bg-yellow-100 text-yellow-800 border border-yellow-200":
              variant === "warning",
            "bg-red-100 text-red-800 border border-red-200":
              variant === "error",
            "bg-blue-100 text-blue-800 border border-blue-200":
              variant === "info",
            // Tamaños
            "px-2 py-0.5 text-xs": size === "sm",
            "px-3 py-1 text-sm": size === "md",
            "px-4 py-1.5 text-base": size === "lg",
          },
          className,
        )}
        {...props}
      >
        {children}
      </span>
    );
  },
);

Badge.displayName = "Badge";

export default Badge;
