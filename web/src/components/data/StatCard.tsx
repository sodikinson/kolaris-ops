import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { revealProps } from "./reveal"

export type StatCardProps = {
  icon: LucideIcon
  label: string
  value: ReactNode
  delta?: ReactNode
  footer?: ReactNode
  href?: string
  index?: number
  className?: string
}

export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  footer,
  href,
  index,
  className,
}: StatCardProps) {
  const reveal = revealProps(index)
  const rootProps = {
    className: cn("group/stat block h-full rounded-xl", reveal.className, className),
    style: reveal.style,
  }

  const card = (
    <Card
      className={cn(
        "relative h-full overflow-hidden",
        href && "transition-shadow group-hover/stat:shadow-pop",
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-10 size-28 rounded-full bg-arus opacity-10 blur-2xl"
      />
      <div className="relative flex flex-col gap-3 p-card">
        <div className="flex min-h-9 items-start gap-2 text-small text-muted-foreground">
          <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{label}</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <p className="text-kpi text-foreground">{value}</p>
          {delta}
        </div>
        {footer}
      </div>
    </Card>
  )

  return href ? (
    <a href={href} {...rootProps}>
      {card}
    </a>
  ) : (
    <div {...rootProps}>{card}</div>
  )
}
