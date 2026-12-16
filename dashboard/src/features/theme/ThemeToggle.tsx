"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./useTheme";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} className={className}>
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
