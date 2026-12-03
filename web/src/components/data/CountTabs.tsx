import type { Ref } from "react"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toneClasses, type Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export type CountTabItem = {
  value: string
  label: string
  count: number
  tone?: Tone
}

export type CountTabsProps = {
  items: readonly CountTabItem[]
  ariaLabel: string
  listRef?: Ref<HTMLDivElement>
}

export function CountTabs({ items, ariaLabel, listRef }: CountTabsProps) {
  return (
    <TabsList
      ref={listRef}
      aria-label={ariaLabel}
      className="h-auto! w-full flex-wrap justify-start gap-2 bg-transparent p-0"
    >
      {items.map(({ value, label, count, tone }) => (
        <TabsTrigger
          key={value}
          value={value}
          className="h-8 flex-none gap-2 border-input bg-card px-3 text-small hover:bg-accent data-[state=active]:border-brand-strong data-[state=active]:bg-accent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none"
        >
          {label}
          <span
            className={cn(
              "rounded-full px-1.5 text-caption tabular-nums",
              tone
                ? [toneClasses[tone].soft, toneClasses[tone].fg]
                : "bg-secondary text-secondary-foreground",
            )}
          >
            {count}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
