import type { ReactNode, Ref } from "react"
import { cn } from "@/lib/utils"

export type SectionHeadingProps = {
  id: string
  title: ReactNode
  description?: ReactNode
  level?: 2 | 3
  headingRef?: Ref<HTMLHeadingElement>
  focusable?: boolean
  className?: string
}

export function SectionHeading({
  id,
  title,
  description,
  level = 2,
  headingRef,
  focusable = false,
  className,
}: SectionHeadingProps) {
  const Heading = level === 2 ? "h2" : "h3"

  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <Heading
        id={id}
        ref={headingRef}
        tabIndex={focusable ? -1 : undefined}
        className="w-fit rounded-sm text-card-title text-foreground"
      >
        {title}
      </Heading>
      {description ? (
        <p className="text-small text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}
