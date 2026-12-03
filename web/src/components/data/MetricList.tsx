import type { ComponentProps, ReactNode } from "react"
import { ArrowUpRight } from "lucide-react"
import { toneClasses, toneLabel, type Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export type MetricItem = {
  label: ReactNode
  value: ReactNode
  tone?: Tone
  href?: string
}

export type MetricListProps = Omit<ComponentProps<"dl">, "children"> & {
  items: MetricItem[]
}

export function MetricList({ items, className, ...props }: MetricListProps) {
  return (
    <dl className={cn("flex flex-col gap-4", className)} {...props}>
      {items.map(({ label, value, tone = "neutral", href }, index) => (
        <div key={index} className="flex items-center justify-between gap-4">
          <dt className="flex min-w-0 items-center gap-2.5 text-small text-foreground">
            <span
              aria-hidden="true"
              className={cn("size-2 shrink-0 rounded-full", toneClasses[tone].solid)}
            />
            {tone !== "neutral" ? (
              <span className="sr-only">{toneLabel[tone]}: </span>
            ) : null}
            {href ? (
              <a
                href={href}
                className="inline-flex items-center gap-1 rounded-sm underline-offset-4 hover:underline"
              >
                {label}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground"
                />
              </a>
            ) : (
              label
            )}
          </dt>
          <dd className="shrink-0 text-small font-semibold tabular-nums text-foreground">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
