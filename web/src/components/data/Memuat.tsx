import { cn } from "@/lib/utils"
import { SourceStamp } from "./SourceStamp"

export function BarMemuat({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-sm bg-secondary", className)}
    />
  )
}

export function StempelMemuat({ source }: { source: string }) {
  return (
    <div className="relative min-w-0">
      <SourceStamp
        aria-hidden="true"
        source={source}
        updatedAt="2026-12-28T16:59:00Z"
        className="invisible"
      />
      <BarMemuat className="absolute inset-x-0 top-0.5 h-3" />
    </div>
  )
}
