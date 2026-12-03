import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

export type RadioCardProps = Omit<ComponentProps<"input">, "type" | "children"> & {
  children: ReactNode
}

export function RadioCard({ children, className, ...props }: RadioCardProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-accent has-checked:border-brand-strong has-checked:bg-accent has-disabled:cursor-not-allowed has-disabled:hover:bg-card",
        className,
      )}
    >
      <input
        type="radio"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
        {...props}
      />
      <span className="flex min-w-0 flex-col gap-0.5">{children}</span>
    </label>
  )
}
