// Componente Button reutilizable
import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "default", size = "md", disabled, ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200",
          {
            // Variantes
            "bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-300":
              variant === "default",
            "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 shadow-lg":
              variant === "primary",
            "bg-white border border-gray-300 text-gray-900 hover:bg-gray-50 focus:ring-blue-500":
              variant === "secondary",
            "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500":
              variant === "danger",
            "bg-transparent text-gray-900 hover:bg-gray-100 focus:ring-gray-300":
              variant === "ghost",
            // Tamaños
            "px-3 py-1.5 text-sm": size === "sm",
            "px-4 py-2 text-base": size === "md",
            "px-6 py-3 text-lg": size === "lg",
          },
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export default Button;
