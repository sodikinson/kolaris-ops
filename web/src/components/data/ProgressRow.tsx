import type { ComponentProps, ReactNode } from "react"
import { Progress } from "@/components/ui/progress"
import { formatAngka, formatPersen } from "@/lib/format"
import { cn } from "@/lib/utils"

type ProgressRowBase = Omit<ComponentProps<"div">, "children"> & {
  label: string
}

type ProgressRowCount = {
  pembilang: number
  penyebut: number
  unavailableText?: string
  percent?: undefined
  valueLabel?: undefined
}

type ProgressRowPercent = {
  percent: number
  valueLabel?: ReactNode
  pembilang?: undefined
  penyebut?: undefined
  unavailableText?: undefined
}

export type ProgressRowProps = ProgressRowBase &
  (ProgressRowCount | ProgressRowPercent)

export function ProgressRow({
  label,
  pembilang,
  penyebut,
  unavailableText = "Belum tersedia",
  percent,
  valueLabel,
  className,
  ...props
}: ProgressRowProps) {
  const adaCacah = penyebut !== undefined
  const tersedia = adaCacah ? penyebut > 0 : true
  const mentah = adaCacah ? (tersedia ? (pembilang / penyebut) * 100 : 0) : percent
  const persen = Math.min(100, Math.max(0, mentah))

  let teksNilai: ReactNode
  let teksAria: string
  if (!adaCacah) {
    teksNilai = valueLabel ?? formatPersen(persen)
    teksAria = formatPersen(persen)
  } else if (!tersedia) {
    teksNilai = (
      <span aria-hidden="true" className="font-normal text-muted-foreground">
        –
      </span>
    )
    teksAria = unavailableText
  } else {
    const cacah = `${formatAngka(pembilang)}/${formatAngka(penyebut)}`
    teksNilai = (
      <>
        {cacah}{" "}
        <span className="font-normal text-muted-foreground">
          ({formatPersen(persen)})
        </span>
      </>
    )
    teksAria = `${formatAngka(pembilang)} dari ${formatAngka(penyebut)} (${formatPersen(persen)})`
  }

  return (
    <div
      className={cn(
        "grid grid-cols-[7rem_minmax(0,1fr)_6.5rem] items-center gap-x-3 gap-y-1",
        className
      )}
      {...props}
    >
      <span className="text-small text-foreground">{label}</span>
      <Progress
        value={persen}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(persen)}
        aria-valuetext={teksAria}
        className="h-2.5 bg-border [&_[data-slot=progress-indicator]]:rounded-full [&_[data-slot=progress-indicator]]:bg-brand"
      />
      <span className="text-right text-small font-semibold whitespace-nowrap tabular-nums text-foreground">
        {teksNilai}
      </span>
      {tersedia ? null : (
        <span className="col-start-2 col-span-2 text-caption text-muted-foreground">
          {unavailableText}
        </span>
      )}
    </div>
  )
}
