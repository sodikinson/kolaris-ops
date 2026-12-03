import type { ComponentProps } from "react"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"
import { formatPersen } from "@/lib/format"
import { toneClasses, type Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export type DeltaChipProps = Omit<ComponentProps<"span">, "children"> & {
  value: number
  baseline?: string
  positiveIsGood?: boolean
  fractionDigits?: number
}

export function DeltaChip({
  value,
  baseline,
  positiveIsGood = true,
  fractionDigits = 1,
  className,
  ...props
}: DeltaChipProps) {
  if (!Number.isFinite(value)) return null

  const arah = Math.sign(Math.round(value * 10 ** fractionDigits))
  const tone: Tone =
    arah === 0 ? "neutral" : arah > 0 === positiveIsGood ? "success" : "danger"
  const classes = toneClasses[tone]
  const Icon = arah > 0 ? ArrowUp : arah < 0 ? ArrowDown : Minus
  const kata = arah > 0 ? "naik" : arah < 0 ? "turun" : "tidak berubah"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-caption whitespace-nowrap tabular-nums",
        classes.soft,
        classes.fg,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="size-3" />
      <span className="sr-only">{kata} </span>
      {formatPersen(value, { fractionDigits, signed: true })}
      {baseline ? <span className="sr-only"> {baseline}</span> : null}
    </span>
  )
}
