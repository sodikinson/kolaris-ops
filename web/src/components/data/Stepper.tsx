import { Check, TriangleAlert, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type StepStatus =
  | "selesai"
  | "sekarang"
  | "ditolak"
  | "perlu-diperbaiki"
  | "berikutnya"

export type StepItem = {
  id: string
  label: string
  status: StepStatus
  caption?: string
}

export type StepperProps = {
  items: readonly StepItem[]
  ariaLabel: string
  onSelect?: (index: number) => void
  className?: string
}

const gayaStatus: Record<
  StepStatus,
  { garis: string; bulatan: string; teks: string; caption: string }
> = {
  selesai: {
    garis: "border-brand-strong",
    bulatan: "bg-tone-success-soft text-tone-success-fg",
    teks: "text-tone-success-fg",
    caption: "Selesai",
  },
  sekarang: {
    garis: "border-brand-strong",
    bulatan: "bg-primary text-primary-foreground",
    teks: "text-foreground",
    caption: "Langkah ini",
  },
  ditolak: {
    garis: "border-destructive",
    bulatan: "bg-tone-danger-soft text-tone-danger-fg",
    teks: "text-tone-danger-fg",
    caption: "Ditolak",
  },
  "perlu-diperbaiki": {
    garis: "border-destructive",
    bulatan: "bg-tone-danger-soft text-tone-danger-fg",
    teks: "text-tone-danger-fg",
    caption: "Perlu diperbaiki",
  },
  berikutnya: {
    garis: "border-border",
    bulatan: "bg-muted text-muted-foreground",
    teks: "text-muted-foreground",
    caption: "Berikutnya",
  },
}

function Isi({ item, index }: { item: StepItem; index: number }) {
  const gaya = gayaStatus[item.status]

  return (
    <>
      <span className="flex items-start gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full text-caption tabular-nums",
            gaya.bulatan,
          )}
        >
          {item.status === "selesai" ? (
            <Check className="size-3" />
          ) : item.status === "ditolak" ? (
            <X className="size-3" />
          ) : item.status === "perlu-diperbaiki" ? (
            <TriangleAlert className="size-3" />
          ) : (
            index + 1
          )}
        </span>
        <span
          className={cn(
            "min-w-0 text-small font-medium",
            item.status === "berikutnya"
              ? "text-muted-foreground"
              : "text-foreground",
          )}
        >
          {item.label}
        </span>
      </span>
      <span className={cn("pl-7 text-caption", gaya.teks)}>
        {item.caption ?? gaya.caption}
      </span>
    </>
  )
}

export function Stepper({ items, ariaLabel, onSelect, className }: StepperProps) {
  return (
    <ol
      aria-label={ariaLabel}
      className={cn("grid gap-3", className)}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item, index) => {
        const aktif = item.status === "sekarang" || item.status === "ditolak"
        const kelas = cn(
          "flex min-w-0 flex-col gap-1 border-t-2 pt-2",
          gayaStatus[item.status].garis,
        )

        return onSelect ? (
          <li key={item.id} className="min-w-0">
            <button
              type="button"
              aria-current={aktif ? "step" : undefined}
              onClick={() => onSelect(index)}
              className={cn(
                kelas,
                "w-full rounded-b-md text-left transition-colors hover:bg-accent",
              )}
            >
              <Isi item={item} index={index} />
            </button>
          </li>
        ) : (
          <li
            key={item.id}
            aria-current={aktif ? "step" : undefined}
            className={kelas}
          >
            <Isi item={item} index={index} />
          </li>
        )
      })}
    </ol>
  )
}
