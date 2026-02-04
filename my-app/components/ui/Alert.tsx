"use client";

import * as React from "react";

interface AlertProps {
  children: React.ReactNode;
  variant?: "default" | "destructive";
  className?: string;
}

interface AlertDescriptionProps {
  children: React.ReactNode;
}

export function Alert({
  children,
  variant = "default",
  className = "",
}: AlertProps) {
  const variantStyles = {
    default: "bg-blue-50 border-blue-200 text-blue-900",
    destructive: "bg-red-50 border-red-200 text-red-900",
  };

  return (
    <div
      className={`relative w-full rounded-lg border p-4 ${variantStyles[variant]} ${className}`}
      role="alert"
    >
      <div className="flex gap-3">{children}</div>
    </div>
  );
}

export function AlertDescription({ children }: AlertDescriptionProps) {
  return <div className="text-sm [&_p]:leading-relaxed">{children}</div>;
}
