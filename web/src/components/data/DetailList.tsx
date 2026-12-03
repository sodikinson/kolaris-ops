import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

const columnClasses = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
} as const

export type DetailListProps = ComponentProps<"dl"> & {
  columns?: keyof typeof columnClasses
}

export function DetailList({
  columns = 2,
  className,
  ...props
}: DetailListProps) {
  return (
    <dl
      className={cn("grid gap-x-6 gap-y-4", columnClasses[columns], className)}
      {...props}
    />
  )
}

export type DetailItemProps = ComponentProps<"div"> & {
  label: ReactNode
}

export function DetailItem({
  label,
  children,
  className,
  ...props
}: DetailItemProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)} {...props}>
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body text-foreground wrap-break-word">{children}</dd>
    </div>
  )
}
