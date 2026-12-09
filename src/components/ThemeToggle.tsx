"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { setStoredTheme, type Theme } from "@/lib/storage";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  // Hydrates from the class the inline anti-flash script already applied to
  // <html>, so this never fights that script over the initial value.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    setStoredTheme(next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      title={theme === "dark" ? "Modo claro" : "Modo escuro"}
      className="flex items-center justify-center rounded-full bg-[var(--kawaii-pink)] h-9 w-9 text-[var(--kawaii-ink)] hover:brightness-95 transition"
    >
      {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
