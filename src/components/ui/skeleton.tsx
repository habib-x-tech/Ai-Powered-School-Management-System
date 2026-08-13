import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md",
        // Use a neutral indigo-tinted gray instead of amber/yellow accent.
        // Subtle gradient gives a "liquid glass water" shimmer effect.
        "bg-gradient-to-r from-indigo-500/10 via-muted to-indigo-500/10",
        "dark:from-indigo-500/15 dark:via-muted dark:to-indigo-500/15",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
