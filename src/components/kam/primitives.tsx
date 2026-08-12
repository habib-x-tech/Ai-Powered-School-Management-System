"use client";
import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// ---------- Glass Card ----------
export function GlassCard({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("glass p-6", className)} {...props}>
      {children}
    </div>
  );
}

// ---------- Stat Card ----------
interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  change?: string;
  trend?: "up" | "down" | "neutral";
  accent?: "default" | "success" | "warning" | "danger" | "info";
}

export function StatCard({ label, value, icon, change, trend = "neutral", accent = "default" }: StatCardProps) {
  const accentClasses = {
    default: "from-primary/15 to-primary/5 text-primary",
    success: "from-emerald-500/15 to-emerald-500/5 text-emerald-600 dark:text-emerald-400",
    warning: "from-amber-500/15 to-amber-500/5 text-amber-600 dark:text-amber-400",
    danger: "from-rose-500/15 to-rose-500/5 text-rose-600 dark:text-rose-400",
    info: "from-sky-500/15 to-sky-500/5 text-sky-600 dark:text-sky-400",
  }[accent];

  return (
    <GlassCard className="relative overflow-hidden hover-lift">
      <div className={cn("absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br blur-2xl", accentClasses)} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
          {change && (
            <p className={cn("mt-1 text-xs", trend === "up" ? "text-emerald-500" : trend === "down" ? "text-rose-500" : "text-muted-foreground")}>
              {trend === "up" ? "▲" : trend === "down" ? "▼" : "•"} {change}
            </p>
          )}
        </div>
        {icon && <div className={cn("rounded-xl bg-gradient-to-br p-3", accentClasses)}>{icon}</div>}
      </div>
    </GlassCard>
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex gap-2">{action}</div>}
    </div>
  );
}

// ---------- Section Title ----------
export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

// ---------- Badge helpers ----------
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    present: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    absent: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
    late: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
    excused: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20",
    "not-marked": "bg-muted/40 text-muted-foreground border-border/40",
    published: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    draft: "bg-muted/40 text-muted-foreground border-border/40",
    archived: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
    pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
    evaluated: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    "in-review": "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20",
    pass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    fail: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
    active: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    suspended: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
  };
  const cls = map[status] || "bg-muted/40 text-muted-foreground border-border/40";
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium capitalize", cls)}>{status.replace("-", " ")}</span>;
}

// ---------- KAM logo mark ----------
// Renders the official school emblem. The image is a circular seal; we wrap
// it in a soft rounded container with a subtle glow for premium feel.
export function KamLogo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <div
      className={cn("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {/* Soft ambient glow */}
      <div
        className="absolute inset-0 rounded-full blur-md opacity-50"
        style={{
          background: "conic-gradient(from 0deg, oklch(0.59 0.22 256), oklch(0.62 0.24 310), oklch(0.66 0.24 350), oklch(0.65 0.22 160), oklch(0.59 0.22 256))",
        }}
      />
      {/* Logo image */}
      <img
        src="/kam-logo.png"
        alt="Kaliachak Abasik Mission logo"
        className="relative h-full w-full object-contain rounded-full"
        style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.18))" }}
      />
    </div>
  );
}
