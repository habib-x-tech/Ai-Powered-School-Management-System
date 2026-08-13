"use client";
import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// ---------- Glass Card ----------
export function GlassCard({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("glass p-5 sm:p-6", className)} {...props}>
      {children}
    </div>
  );
}

// ---------- Stat Card ----------
// iOS Control Center-inspired tile: monochromatic opacity layering,
// squircle shape, subtle ambient color pickup, tabular numerals.
interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  change?: string;
  trend?: "up" | "down" | "neutral";
  accent?: "default" | "success" | "warning" | "danger" | "info";
}

export function StatCard({ label, value, icon, change, trend = "neutral", accent = "default" }: StatCardProps) {
  // Refined accent palette — indigo default, semantic colors only where meaningful
  const accentStyles = {
    default: { tile: "from-indigo-500/12 to-indigo-500/4", icon: "text-indigo-600 dark:text-indigo-400", glow: "bg-indigo-500/15" },
    success: { tile: "from-emerald-500/12 to-emerald-500/4", icon: "text-emerald-600 dark:text-emerald-400", glow: "bg-emerald-500/15" },
    warning: { tile: "from-amber-500/12 to-amber-500/4", icon: "text-amber-600 dark:text-amber-400", glow: "bg-amber-500/15" },
    danger: { tile: "from-rose-500/12 to-rose-500/4", icon: "text-rose-600 dark:text-rose-400", glow: "bg-rose-500/15" },
    info: { tile: "from-teal-500/12 to-teal-500/4", icon: "text-teal-600 dark:text-teal-400", glow: "bg-teal-500/15" },
  }[accent];

  return (
    <div className={`ios-tile hover-lift p-5 bg-gradient-to-br ${accentStyles.tile}`}>
      <div className={`hidden lg:block absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl pointer-events-none ${accentStyles.glow}`} aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground font-semibold truncate">{label}</p>
          <p className="mt-2 text-[2rem] leading-none font-bold tracking-tight text-foreground tabular-nums">{value}</p>
          {change && (
            <p className={`mt-2 text-[11px] font-medium tabular-nums ${trend === "up" ? "text-emerald-500" : trend === "down" ? "text-rose-500" : "text-muted-foreground"}`}>
              {trend === "up" ? "▲" : trend === "down" ? "▼" : "•"} {change}
            </p>
          )}
        </div>
        {icon && (
          <div className={`shrink-0 rounded-[0.875rem] bg-gradient-to-br from-white/40 to-white/5 dark:from-white/10 dark:to-white/0 p-2.5 ${accentStyles.icon}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Empty State ----------
export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {icon && <div className="mb-4 rounded-2xl bg-muted/40 p-4 text-muted-foreground">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted-foreground max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------- Loading State ----------
export function LoadingState({ label = "Loading...", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

// ---------- Error State ----------
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="mb-3 rounded-2xl bg-rose-500/10 p-3 text-rose-500">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <p className="text-sm text-rose-500">{message}</p>
      {onRetry && <button onClick={onRetry} className="mt-3 text-xs text-primary underline">Try again</button>}
    </div>
  );
}

// ---------- Progress Bar ----------
export function ProgressBar({ value, className, accent }: { value: number; className?: string; accent?: "default" | "success" | "warning" | "danger" }) {
  const color = {
    default: "bg-primary",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
  }[accent ?? (value >= 75 ? "success" : value >= 50 ? "default" : value >= 25 ? "warning" : "danger")];
  return (
    <div className={cn("h-2 w-full rounded-full bg-muted/60 overflow-hidden", className)}>
      <div className={cn("h-full rounded-full transition-all duration-500", color)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

// ---------- Page Header ----------
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-[1.75rem] font-bold tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted-foreground leading-snug">{subtitle}</p>}
      </div>
      {action && <div className="flex gap-2 shrink-0">{action}</div>}
    </div>
  );
}

// ---------- Section Title ----------
export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-[0.95rem] font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

// ---------- Badge helpers ----------
export function StatusBadge({ status }: { status: string }) {
  // Refined palette — strong contrast, semantic colors
  const map: Record<string, string> = {
    present: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    absent: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    late: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    excused: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
    "not-marked": "bg-muted/60 text-muted-foreground border-border/60",
    published: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    draft: "bg-muted/60 text-muted-foreground border-border/60",
    archived: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
    pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    evaluated: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    "in-review": "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    pass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    fail: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    suspended: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  };
  const cls = map[status] || "bg-muted/60 text-muted-foreground border-border/60";
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold capitalize", cls)}>{status.replace("-", " ")}</span>;
}

// ---------- KAM logo mark ----------
// Renders the official school emblem. The image is a circular seal; we wrap
// it in a soft rounded container with a subtle indigo-amber glow.
export function KamLogo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <div
      className={cn("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {/* Subtle ambient glow — indigo + amber complementary */}
      <div
        className="absolute inset-0 rounded-full blur-md opacity-40"
        style={{
          background: "linear-gradient(135deg, oklch(0.52 0.21 270), oklch(0.78 0.16 75))",
        }}
      />
      {/* Logo image */}
      <img
        src="/kam-logo.png"
        alt="Kaliachak Abasik Mission logo"
        className="relative h-full w-full object-contain rounded-full"
        style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.2))" }}
      />
    </div>
  );
}
