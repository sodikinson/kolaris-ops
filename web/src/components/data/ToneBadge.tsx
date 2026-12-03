import type { ComponentProps } from "react"
import { Badge } from "@/components/ui/badge"
import { toneClasses, type Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export type ToneBadgeProps = ComponentProps<"span"> & {
  tone: Tone
  dot?: boolean
}

export function ToneBadge({
  tone,
  dot = false,
  className,
  children,
  ...props
}: ToneBadgeProps) {
  const classes = toneClasses[tone]

  return (
    <Badge
      variant="ghost"
      className={cn("gap-1.5 text-caption", classes.soft, classes.fg, className)}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", classes.solid)}
        />
      )}
      {children}
    </Badge>
  )
}
