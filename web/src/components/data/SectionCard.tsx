import type { ComponentProps, ReactNode } from "react"
import {
  Card,
  CardAction,
  CardDescription,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { revealProps } from "./reveal"

export type SectionCardProps = Omit<ComponentProps<typeof Card>, "title"> & {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  divider?: boolean
  index?: number
  headingLevel?: 2 | 3
  contentClassName?: string
}

export function SectionCard({
  title,
  description,
  action,
  footer,
  divider = false,
  index,
  headingLevel = 2,
  className,
  contentClassName,
  style,
  children,
  ...props
}: SectionCardProps) {
  const reveal = revealProps(index)

  return (
    <Card
      className={cn(reveal.className, className)}
      style={{ ...reveal.style, ...style }}
      {...props}
    >
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-card py-4",
          divider && "border-b",
        )}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <CardTitle
            role="heading"
            aria-level={headingLevel}
            className="text-card-title"
          >
            {title}
          </CardTitle>
          {description ? (
            <CardDescription className="text-small">{description}</CardDescription>
          ) : null}
        </div>
        {action ? <CardAction>{action}</CardAction> : null}
      </div>
      <div
        className={cn(
          "flex-1 px-card pb-card",
          divider ? "pt-card" : "pt-0",
          contentClassName,
        )}
      >
        {children}
      </div>
      {footer ? (
        <div className="flex items-center border-t px-card py-3">{footer}</div>
      ) : null}
    </Card>
  )
}
