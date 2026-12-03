import type { ReactNode } from "react"
import { CircleCheck, CircleX, Minus } from "lucide-react"
import { toneClasses } from "@/lib/status"
import { cn } from "@/lib/utils"

export type HasilPemeriksaan = "lulus" | "gagal" | "dilewati"

const hasilPemeriksaan = {
  lulus: { icon: CircleCheck, tone: "success", status: "Lulus" },
  gagal: { icon: CircleX, tone: "danger", status: "Gagal" },
  dilewati: { icon: Minus, tone: "neutral", status: "Tidak diperiksa" },
} as const

export function BarisPemeriksaan({
  hasil,
  label,
  children,
}: {
  hasil: HasilPemeriksaan
  label: string
  children?: ReactNode
}) {
  const { icon: Icon, tone, status } = hasilPemeriksaan[hasil]

  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 size-4 shrink-0", toneClasses[tone].fg)}
      />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-body">
          <span className="font-semibold text-foreground">{label}</span>
          <span className={cn("text-small font-medium", toneClasses[tone].fg)}>
            {status}
          </span>
        </p>
        {children ? (
          <div className="mt-0.5 text-small text-muted-foreground">{children}</div>
        ) : null}
      </div>
    </li>
  )
}

export function DaftarPemeriksaan({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <ul
      aria-label={label}
      className="flex flex-col divide-y rounded-lg border bg-card px-4 py-3"
    >
      {children}
    </ul>
  )
}
