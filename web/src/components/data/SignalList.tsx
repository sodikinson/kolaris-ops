import type { ComponentProps, ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { toneClasses, toneLabel, type Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export type SignalItem = {
  id?: string
  tone: Tone
  text: ReactNode
  detail?: ReactNode
  href?: string
}

export type SignalListProps = Omit<ComponentProps<"ul">, "children"> & {
  items: SignalItem[]
}

const rowClass =
  "flex w-full items-center gap-3 rounded-md px-2 py-2 text-small text-foreground"

function Lead({ tone, text }: Pick<SignalItem, "tone" | "text">) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", toneClasses[tone].solid)}
      />
      {tone !== "neutral" ? (
        <span className="sr-only">{toneLabel[tone]}: </span>
      ) : null}
      <span className="min-w-0 flex-1">{text}</span>
    </>
  )
}

export function SignalList({ items, className, ...props }: SignalListProps) {
  return (
    <ul className={cn("-mx-2 flex flex-col", className)} {...props}>
      {items.map(({ id, tone, text, detail, href }, index) => (
        <li key={id ?? index}>
          {detail ? (
            <details className="group">
              <summary
                className={cn(
                  rowClass,
                  "cursor-pointer list-none hover:bg-accent [&::-webkit-details-marker]:hidden",
                )}
              >
                <Lead tone={tone} text={text} />
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                />
              </summary>
              <div className="mt-1 mr-2 mb-2 ml-5 rounded-md bg-muted p-3 text-small text-muted-foreground">
                {detail}
              </div>
            </details>
          ) : href ? (
            <a href={href} className={cn(rowClass, "hover:bg-accent")}>
              <Lead tone={tone} text={text} />
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
            </a>
          ) : (
            <div className={rowClass}>
              <Lead tone={tone} text={text} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
