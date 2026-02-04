"use client";

import { useEffect } from "react";

export default function ThemeToggle({ className }: { className?: string }) {
  useEffect(() => {
    // Forzar siempre modo claro
    delete document.body.dataset.theme;
    localStorage.setItem("theme", "light");
  }, []);

  // Retornar null para no mostrar el botón
  return null;
}
