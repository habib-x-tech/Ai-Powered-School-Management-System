"use client";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Mount flag is required because next-themes reads from localStorage which is
    // only available client-side; rendering the icon before mount causes hydration
    // mismatches. We intentionally set state on mount here.
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-9 w-9 rounded-xl glass-soft" />;
  }

  const cycle = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return (
    <button
      onClick={cycle}
      title={`Theme: ${theme}`}
      className={cn("inline-flex items-center justify-center h-9 w-9 rounded-xl glass-soft hover:bg-card/80 transition-colors")}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
